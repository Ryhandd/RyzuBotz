<div align="center">

# 🎵 RyzuBotz

**Bot Discord untuk musik YouTube dan gambar anime, dengan prefix `.` dan Slash Command `/`.**

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord&logoColor=white)
![yt-dlp](https://img.shields.io/badge/audio-yt--dlp-red?logo=youtube&logoColor=white)
![Gratis](https://img.shields.io/badge/biaya-100%25%20gratis-brightgreen)

[Fitur](#-fitur) • [Instalasi](#-instalasi) • [Konfigurasi](#%EF%B8%8F-konfigurasi) • [Daftar Perintah](#-daftar-perintah) • [Troubleshooting](#-troubleshooting)

</div>

---

## ✨ Fitur

- 🎶 **Musik YouTube berkualitas tinggi.** Bisa pakai judul atau link (video, Shorts, live, youtu.be). Audio Opus diputar tanpa re-encode.
- 📜 **Antrean lengkap**: skip, pause/resume, volume 10–200%, repeat (lagu/antrean), shuffle, dan pencarian.
- ⚡ **Cache audio di disk**, jadi lagu yang pernah diputar langsung mulai tanpa diunduh ulang.
- 🔄 **Mesin audio selalu terbaru.** yt-dlp diunduh dan di-update otomatis setiap bot dinyalakan.
- 🌸 **10 perintah gambar anime** (neko, waifu, maid, vtuber, Pinterest, dan lainnya), dengan sumber cadangan otomatis.
- 🤖 **Prefix `.` dan Slash Command `/`.** Slash command didaftarkan otomatis.
- 👋 **Auto-leave** saat voice channel kosong, dan **reconnect otomatis** kalau koneksi putus.
- 🩺 **Health check HTTP** (`/health`) untuk UptimeRobot dan hosting.
- 💸 **Gratis sepenuhnya.** Tidak perlu API key berbayar.

---

## 📋 Persyaratan

| Kebutuhan | Keterangan |
| :--- | :--- |
| **Node.js 22 atau lebih baru** | Wajib. yt-dlp memakai Node untuk menembus proteksi YouTube. Cek dengan `node -v`. |
| **Token Bot Discord** | Dari [Discord Developer Portal](https://discord.com/developers/applications). |
| FFmpeg | ✅ Otomatis (`ffmpeg-static`). Tidak perlu install manual. |
| yt-dlp | ✅ Otomatis diunduh ke folder `bin/`. Tidak perlu install manual. |

---

## 🚀 Instalasi

### 1. Buat aplikasi bot di Discord

1. Buka [Discord Developer Portal](https://discord.com/developers/applications), lalu klik **New Application**.
2. Buka tab **Bot**, klik **Reset Token**, lalu salin tokennya.
3. Di bagian **Privileged Gateway Intents**, aktifkan **Server Members Intent** dan **Message Content Intent**.
4. Buka **OAuth2 → URL Generator**:
   - **Scopes:** `bot` dan `applications.commands`
   - **Bot Permissions:** `Connect`, `Speak`, `Send Messages`, `Embed Links`, `Read Message History`, `Use Voice Activity`
5. Buka URL yang dihasilkan untuk mengundang bot ke server kamu.

### 2. Unduh dan pasang

```bash
git clone https://github.com/Ryhandd/RyzuBotz.git
cd RyzuBotz
npm install
```

### 3. Atur konfigurasi

```bash
cp .env.example .env      # Windows: copy .env.example .env
```

Buka `.env`, lalu isi minimal:

```env
DISCORD_TOKEN=token_bot_kamu
PREFIX=.
```

### 4. Jalankan

```bash
npm start
```

Kalau berhasil, log akan menampilkan `✅ Audio engine (yt-dlp) siap!` dan `🤖 Ryzu Discord Bot online!`. Coba ketik `.play kokoronashi` di server kamu.

> 💡 Slash command (`/`) didaftarkan secara global. Discord kadang butuh beberapa menit sampai menunya muncul.

---

## ⚙️ Konfigurasi

Semua pengaturan ada di file `.env`. Lihat `.env.example` untuk template lengkap.

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `DISCORD_TOKEN` | — | **Wajib.** Token bot Discord. |
| `PREFIX` | `.` | Prefix perintah teks. |
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Alamat web server health check. |
| `YTDLP_COOKIES` | — | Path `cookies.txt` kalau YouTube meminta login (lihat [Troubleshooting](#-troubleshooting)). |
| `YTDLP_PATH` | — | Pakai binary yt-dlp milik sendiri (melewati unduh otomatis). |
| `YTDLP_AUTO_UPDATE` | `1` | Set `0` untuk mematikan update yt-dlp saat start. |
| `MUSIC_CACHE` | `1` | Set `0` untuk streaming langsung tanpa cache. |
| `MUSIC_CACHE_DIR` | `./cache/music` | Lokasi cache audio. |
| `MUSIC_CACHE_MAX_MB` | `1500` | Batas ukuran cache. File terlama dihapus otomatis. |
| `MAX_QUEUE_SIZE` | `100` | Jumlah maksimal lagu per antrean. |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info`, atau `debug`. |

---

## 📖 Daftar Perintah

Setiap perintah bisa dipakai dengan prefix (`.play`) maupun slash (`/play`).

### 🎵 Musik

| Perintah | Alias | Fungsi |
| :--- | :--- | :--- |
| `.play <judul / link>` | `.p` | Putar lagu dari YouTube, atau tambahkan ke antrean. |
| `.search <kata kunci>` | `.cari` | Tampilkan 8 hasil pencarian teratas tanpa memutar. |
| `.skip` | `.s` | Lewati lagu yang sedang diputar. |
| `.pause` / `.resume` | — | Jeda atau lanjutkan lagu. |
| `.stop` | `.clear` | Hentikan musik, kosongkan antrean, dan keluar dari voice. |
| `.queue [halaman]` | `.q`, `.list` | Lihat antrean lagu. |
| `.volume <10-200>` | `.vol`, `.v` | Atur volume. |
| `.repeat <off/one/queue>` | `.loop` | Ulangi lagu ini atau seluruh antrean. |
| `.shuffle` | `.acak` | Acak urutan antrean. |
| `.leave` | `.dc`, `.out` | Keluarkan bot dari voice channel. |

### 🌸 Gambar Anime

| Perintah | Fungsi |
| :--- | :--- |
| `.neko` · `.waifu` · `.awoo` · `.foxgirl` · `.maid` | Gambar karakter random. |
| `.vtuber` · `.bluearchive` · `.headphones` · `.hoodie` | Gambar random sesuai tema. |
| `.pinterest <kata kunci>` | Cari gambar dari Pinterest (alias `.pin`). |

### 🛠️ Utilitas

| Perintah | Fungsi |
| :--- | :--- |
| `.help` | Tampilkan semua perintah (alias `.h`, `.menu`). |
| `.status` | Uptime, RAM, jumlah server, antrean aktif, dan status audio engine. |
| `.cache [info/clear/trim]` | Lihat, hapus, atau rapikan cache musik. |

---

## 🧯 Troubleshooting

| Masalah | Solusi |
| :--- | :--- |
| **Lagu gagal diputar** | Pastikan `node -v` menunjukkan v22 atau lebih baru. Periksa log yang diawali `[ytdlp]`. Server juga harus bisa mengakses `github.com` (untuk mengunduh yt-dlp) dan YouTube. |
| **"Sign in to confirm you're not a bot"** | Biasanya terjadi di VPS karena IP datacenter diblokir YouTube. Ekspor cookies YouTube dari browser (format Netscape, misalnya lewat ekstensi *Get cookies.txt LOCALLY*), simpan sebagai `cookies.txt`, lalu isi `YTDLP_COOKIES=./cookies.txt`. Sebaiknya pakai akun cadangan. |
| **Bot masuk voice tapi tidak ada suara** | Pastikan bot punya izin **Connect** dan **Speak** di voice channel tersebut. |
| **Menu `/` tidak muncul** | Tunggu beberapa menit, lalu pastikan bot diundang dengan scope `applications.commands`. |
| **"An invalid token was provided"** | Token di `.env` salah atau kosong. Buat token baru di Developer Portal. |
| **Lagu pertama lambat mulai** | Normal. Audio diunduh dulu ke cache, jadi putaran berikutnya langsung mulai. |
| **Port 3000 sudah dipakai** | Ganti `PORT` di `.env`. |

---

## ☁️ Deploy ke Hosting / VPS

1. Upload atau clone project ini ke server, lalu pastikan Node.js 22+ terpasang.
2. Jalankan `npm install`, lalu isi `.env`.
3. Start command: `npm start`.
4. Untuk monitoring, arahkan [UptimeRobot](https://uptimerobot.com) (tipe HTTP(s)) ke `https://alamat-hosting-kamu/health`. Endpoint ini membalas **200** saat bot sehat dan **503** saat bermasalah.

| Endpoint | Isi |
| :--- | :--- |
| `GET /` | Teks "RyzuBotz Online!" |
| `GET /health` | Status Discord, audio engine, dan cache (JSON) |
| `GET /status` | Uptime, RAM, versi Node (JSON) |

---

## 📁 Struktur Project

```text
RyzuBotz/
├── index.js          # Entry point: client Discord, loader command, web server
├── commands/         # 24 perintah (musik, gambar, utilitas)
├── utils/
│   ├── audio.js      # Unduh audio via yt-dlp → remux ogg/opus → cache
│   ├── ytdlp.js      # Unduh, update, dan jalankan yt-dlp
│   ├── player.js     # Antrean per server, playback, repeat, auto-leave
│   ├── anime.js      # Helper perintah gambar (dengan sumber cadangan)
│   ├── web.js        # Web server health check
│   └── logger.js     # Logger berlevel
├── bin/              # Binary yt-dlp (otomatis, tidak di-commit)
├── cache/music/      # Cache audio (otomatis, tidak di-commit)
└── .env.example      # Template konfigurasi
```

Dokumentasi teknis lengkap ada di [`ryzubotz.md`](ryzubotz.md).

---

<div align="center">

Dibuat dengan ❤️ oleh **[Ryhandd](https://github.com/Ryhandd)**

</div>
