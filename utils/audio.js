// Resolver audio YouTube berbasis yt-dlp + cache file (disk).
//
// Alur:
//   1) yt-dlp mengunduh format audio terbaik (prioritas Opus, itag 251 ~130-160 kbps),
//   2) remux WEBM/Opus -> OGG/Opus dengan `-c:a copy` (tanpa re-encode); bila bukan opus,
//      transcode ke opus 128k,
//   3) simpan hasil OGG ke cache disk, lalu putar dari file (stabil, tanpa dropout).
//   Fallback: bila remux gagal, putar file mentah (discord.js transcode via ffmpeg).
//   Bila cache dimatikan (MUSIC_CACHE=0), audio di-stream langsung dari stdout yt-dlp.

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");
const log = require("./logger");
const ytdlp = require("./ytdlp");

// --- Konfigurasi -----------------------------------------------------------
const CACHE_DIR = path.resolve(process.env.MUSIC_CACHE_DIR || path.join(__dirname, "..", "cache", "music"));
const MAX_CACHE_BYTES = Number(process.env.MUSIC_CACHE_MAX_MB || 1500) * 1024 * 1024;
const CACHE_ENABLED = process.env.MUSIC_CACHE !== "0";
const DOWNLOAD_TIMEOUT_MS = Number(process.env.MUSIC_DOWNLOAD_TIMEOUT_MS || 180000);
const AUDIO_FORMAT = "bestaudio[acodec=opus]/bestaudio/best";

if (CACHE_ENABLED) {
  try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (e) { log.warn("audio", "Gagal membuat cache dir:", e.message); }
}

// --- Util ------------------------------------------------------------------
function safeId(videoId) {
  return String(videoId).replace(/[^A-Za-z0-9_-]/g, "");
}

function cachePathFor(videoId) {
  return path.join(CACHE_DIR, `${safeId(videoId)}.ogg`);
}

// Cache metadata: { videoId: { file, size, atime, title } }
function touchCacheIndex(file) {
  // atime dipakai untuk eviction — sentuh file agar tidak dihapus.
  const now = new Date();
  fs.utimes(file, now, now, () => {});
}

/** Hapus file cache paling lama sampai total di bawah batas. */
function enforceCacheLimit() {
  if (!CACHE_ENABLED) return;
  let entries;
  try {
    entries = fs.readdirSync(CACHE_DIR)
      .filter((f) => f.endsWith(".ogg"))
      .map((f) => {
        const p = path.join(CACHE_DIR, f);
        try { const s = fs.statSync(p); return { p, size: s.size, atime: s.atimeMs }; } catch { return null; }
      })
      .filter(Boolean);
  } catch { return; }

  let total = entries.reduce((a, e) => a + e.size, 0);
  if (total <= MAX_CACHE_BYTES) return;

  entries.sort((a, b) => a.atime - b.atime);
  for (const e of entries) {
    if (total <= MAX_CACHE_BYTES) break;
    try { fs.unlinkSync(e.p); total -= e.size; log.debug("audio", "Evict cache:", path.basename(e.p)); } catch {}
  }
}

/** Hapus file .part yang tertinggal dari proses yang mati. */
function cleanupPartialFiles() {
  if (!CACHE_ENABLED) return;
  try {
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const f of fs.readdirSync(CACHE_DIR)) {
      if (!/\.(part|raw)$/.test(f) && !f.includes(".raw.")) continue;
      const p = path.join(CACHE_DIR, f);
      try { if (fs.statSync(p).mtimeMs < cutoff) fs.unlinkSync(p); } catch {}
    }
  } catch {}
}

/** Hapus seluruh isi cache (dipakai command .cache clear). */
function clearCache() {
  if (!fs.existsSync(CACHE_DIR)) return { removed: 0, bytes: 0 };
  let removed = 0, bytes = 0;
  for (const f of fs.readdirSync(CACHE_DIR)) {
    const p = path.join(CACHE_DIR, f);
    try {
      const s = fs.statSync(p);
      if (!s.isFile()) continue;
      bytes += s.size;
      fs.unlinkSync(p);
      removed++;
    } catch {}
  }
  return { removed, bytes };
}

function cacheStats() {
  if (!fs.existsSync(CACHE_DIR)) return { files: 0, bytes: 0, dir: CACHE_DIR, maxBytes: MAX_CACHE_BYTES };
  let files = 0, bytes = 0;
  try {
    for (const f of fs.readdirSync(CACHE_DIR)) {
      const p = path.join(CACHE_DIR, f);
      try { const s = fs.statSync(p); if (s.isFile()) { files++; bytes += s.size; } } catch {}
    }
  } catch {}
  return { files, bytes, dir: CACHE_DIR, maxBytes: MAX_CACHE_BYTES };
}

// --- Download & remux ------------------------------------------------------
/** Unduh audio terbaik via yt-dlp. Return { path, acodec, abr }. */
async function downloadAudio(videoId) {
  const id = safeId(videoId);
  const rawPath = path.join(CACHE_DIR, `${id}.raw`);
  const { stdout } = await ytdlp.run([
    ...ytdlp.baseArgs(),
    "-f", AUDIO_FORMAT,
    "--force-overwrites",
    "--no-simulate",
    "--print", "%(acodec)s|%(abr)s",
    "-o", rawPath,
    `https://www.youtube.com/watch?v=${id}`,
  ], DOWNLOAD_TIMEOUT_MS);
  const [acodec = "", abr = ""] = stdout.trim().split("\n").pop().split("|");
  if (!fs.existsSync(rawPath)) throw new Error("yt-dlp selesai tapi file audio tidak ada");
  return { path: rawPath, acodec, abr: Number(abr) || null };
}

/** WEBM/Opus -> OGG/Opus tanpa re-encode; format lain di-transcode ke opus. */
function remuxToOgg(inputPath, outputPath, copy) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) return reject(new Error("ffmpeg-static tidak tersedia"));
    const codec = copy ? ["-c:a", "copy"] : ["-c:a", "libopus", "-b:a", "128k", "-ar", "48000", "-ac", "2"];
    const args = [
      "-hide_banner", "-loglevel", "error", "-y",
      "-i", inputPath,
      "-vn", "-map", "a:0",
      ...codec,
      "-f", "ogg", outputPath,
    ];
    const ff = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    let errBuf = "";
    ff.stderr.on("data", (d) => { if (errBuf.length < 2000) errBuf += d.toString(); });
    const timer = setTimeout(() => { try { ff.kill("SIGKILL"); } catch {} }, 120000);
    timer.unref?.();
    ff.on("error", (e) => { clearTimeout(timer); reject(e); });
    ff.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve(outputPath);
      try { fs.unlinkSync(outputPath); } catch {}
      reject(new Error(`ffmpeg exit ${code}: ${errBuf.slice(0, 300)}`));
    });
  });
}

// Cegah unduhan ganda untuk video yang sama (mis. repeat / lagu sama di-queue 2x).
const inflight = new Map();

async function prepareFile(videoId) {
  const finalPath = cachePathFor(videoId);
  const start = Date.now();
  const raw = await downloadAudio(videoId);
  const format = { bitrate: raw.abr ? raw.abr * 1000 : null, codec: raw.acodec };
  // Opus: cukup remux (tanpa kehilangan kualitas). Lainnya / bila remux gagal: transcode.
  const modes = raw.acodec.startsWith("opus") ? [true, false] : [false];
  for (const copy of modes) {
    try {
      await remuxToOgg(raw.path, finalPath, copy);
      try { fs.unlinkSync(raw.path); } catch {}
      log.info("audio", `siap ${path.basename(finalPath)} dalam ${((Date.now() - start) / 1000).toFixed(1)}s`);
      enforceCacheLimit();
      return { type: "file", path: finalPath, format, cached: false };
    } catch (e) {
      log.warn("audio", `${copy ? "remux" : "transcode"} gagal: ${e.message}`);
    }
  }
  return { type: "raw", path: raw.path, format, cached: false };
}

/**
 * Siapkan sumber audio untuk videoId.
 * Return salah satu:
 *   { type:'file', path }   -> OGG/Opus siap putar (StreamType.OggOpus)
 *   { type:'raw', path }    -> file mentah (StreamType.Arbitrary)
 *   { type:'stream', stream, kill } -> stdout yt-dlp (StreamType.Arbitrary)
 */
async function resolveAudioSource(videoId, { allowCache = true } = {}) {
  await ytdlp.ensureYtDlp();

  if (CACHE_ENABLED && allowCache) {
    const finalPath = cachePathFor(videoId);
    if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 1024) {
      touchCacheIndex(finalPath);
      log.debug("audio", `cache hit ${path.basename(finalPath)}`);
      return { type: "file", path: finalPath, format: null, cached: true };
    }
    if (!inflight.has(videoId)) {
      inflight.set(videoId, prepareFile(videoId).finally(() => inflight.delete(videoId)));
    }
    return inflight.get(videoId);
  }

  // Tanpa cache: stream langsung dari yt-dlp.
  const proc = ytdlp.spawnStream([
    ...ytdlp.baseArgs(), "-f", AUDIO_FORMAT, "-o", "-", `https://www.youtube.com/watch?v=${safeId(videoId)}`,
  ]);
  return { type: "stream", stream: proc.stdout, kill: () => { try { proc.kill(); } catch {} }, format: null, cached: false };
}

cleanupPartialFiles();

module.exports = {
  resolveAudioSource,
  clearCache,
  cacheStats,
  enforceCacheLimit,
  CACHE_DIR,
  MAX_CACHE_BYTES,
};
