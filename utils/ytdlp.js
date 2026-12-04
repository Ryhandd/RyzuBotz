// Wrapper yt-dlp: unduh binary resmi otomatis (gratis, open source) lalu jalankan via child_process.
//
// Kenapa yt-dlp: YouTube rutin mengubah signature/n-challenge dan mewajibkan PO token.
// youtubei.js sering tertinggal sehingga decipher gagal ("Gagal resolve audio").
// yt-dlp diperbarui hampir tiap minggu dan binary standalone-nya sudah membawa
// solver JS (EJS). Solver itu butuh runtime JS: kita pakai Node yang sedang
// menjalankan bot ini (wajib Node >= 22), atau Deno bila terpasang.

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const axios = require("axios");
const log = require("./logger");

const BIN_DIR = path.resolve(__dirname, "..", "bin");

function assetName() {
  if (process.platform === "win32") return "yt-dlp.exe";
  if (process.platform === "darwin") return "yt-dlp_macos";
  if (process.platform === "linux") return process.arch === "arm64" ? "yt-dlp_linux_aarch64" : "yt-dlp_linux";
  throw new Error(`Platform ${process.platform} tidak didukung — set YTDLP_PATH manual`);
}

const BIN_PATH = process.env.YTDLP_PATH || path.join(BIN_DIR, assetName());

let readyPromise = null;

async function download() {
  const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${assetName()}`;
  log.info("ytdlp", `Mengunduh yt-dlp dari ${url} ...`);
  fs.mkdirSync(BIN_DIR, { recursive: true });
  const tmp = BIN_PATH + ".part";
  const res = await axios.get(url, { responseType: "stream", timeout: 120000, maxRedirects: 10 });
  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(tmp);
    res.data.pipe(out);
    out.on("finish", resolve);
    out.on("error", reject);
    res.data.on("error", reject);
  });
  fs.renameSync(tmp, BIN_PATH);
  if (process.platform !== "win32") fs.chmodSync(BIN_PATH, 0o755);
  log.info("ytdlp", "✅ yt-dlp terpasang di", BIN_PATH);
}

/** Pastikan binary yt-dlp ada. Dipanggil sekali saat start; aman dipanggil berkali-kali. */
function ensureYtDlp() {
  if (!readyPromise) {
    readyPromise = (async () => {
      if (!fs.existsSync(BIN_PATH)) {
        if (process.env.YTDLP_PATH) throw new Error(`YTDLP_PATH tidak ditemukan: ${BIN_PATH}`);
        await download();
      }
      const { stdout } = await run(["--version"], 30000);
      log.info("ytdlp", `yt-dlp versi ${stdout.trim()}`);
      if (!process.env.YTDLP_PATH && process.env.YTDLP_AUTO_UPDATE !== "0") {
        // YouTube sering berubah, versi lama cepat rusak: update tiap start.
        try {
          const r = await run(["-U"], 120000);
          log.info("ytdlp", r.stdout.trim().split("\n").pop());
        } catch (e) {
          log.warn("ytdlp", "auto-update gagal (lanjut pakai versi sekarang):", e.message);
        }
      }
      return BIN_PATH;
    })();
    readyPromise.catch(() => { readyPromise = null; }); // boleh dicoba ulang nanti
  }
  return readyPromise;
}

/** Argumen dasar untuk semua pemanggilan YouTube. */
function baseArgs() {
  const args = ["--no-playlist", "--no-warnings", "--no-progress", "--js-runtimes", `node:${process.execPath}`];
  if (process.env.YTDLP_COOKIES) args.push("--cookies", process.env.YTDLP_COOKIES);
  return args;
}

/** Jalankan yt-dlp dan kumpulkan output. Reject bila exit code != 0. */
function run(args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const proc = spawn(BIN_PATH, args, { windowsHide: true });
    let stdout = "", stderr = "";
    proc.stdout.on("data", (d) => { stdout += d; });
    proc.stderr.on("data", (d) => { if (stderr.length < 4000) stderr += d; });
    const timer = setTimeout(() => { try { proc.kill("SIGKILL"); } catch {} }, timeoutMs);
    timer.unref?.();
    proc.on("error", (e) => { clearTimeout(timer); reject(e); });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve({ stdout, stderr });
      const msg = (stderr.match(/ERROR:.*$/m) || [stderr.trim().split("\n").pop() || `exit ${code}`])[0];
      reject(new Error(msg.slice(0, 300)));
    });
  });
}

/** Jalankan yt-dlp dengan stdout sebagai stream (untuk mode tanpa cache). */
function spawnStream(args) {
  const proc = spawn(BIN_PATH, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  proc.stderr.on("data", (d) => log.debug("ytdlp", String(d).trim()));
  proc.on("error", (e) => log.error("ytdlp", e.message));
  return proc;
}

/** Cari video di YouTube (fallback bila yt-search gagal). */
async function searchFirst(query) {
  const { stdout } = await run(
    [...baseArgs(), "--flat-playlist", "-J", `ytsearch1:${query}`],
    30000
  );
  const entry = JSON.parse(stdout).entries?.[0];
  if (!entry) return null;
  return {
    videoId: entry.id,
    url: `https://www.youtube.com/watch?v=${entry.id}`,
    title: entry.title,
    thumbnail: entry.thumbnails?.at?.(-1)?.url || `https://i.ytimg.com/vi/${entry.id}/hqdefault.jpg`,
    duration: entry.duration ? formatDuration(entry.duration) : "Unknown",
  };
}

function formatDuration(sec) {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

module.exports = { ensureYtDlp, run, spawnStream, baseArgs, searchFirst, BIN_PATH };
