const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "vtuber",
  description: "Kirim gambar vtuber random dari Nekosia",
  title: "🎥 VTuber Random",
  nekosia: "vtuber",
  fallback: "waifu",
  color: "#00ced1",
});
