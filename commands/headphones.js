const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "headphones",
  description: "Kirim gambar headphones random dari Nekosia",
  title: "🎧 Headphones Anime Random",
  nekosia: "headphones",
  fallback: "waifu",
  color: "#ff1493",
});
