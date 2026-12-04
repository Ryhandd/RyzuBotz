const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "foxgirl",
  description: "Kirim gambar foxgirl random dari Nekosia",
  title: "🦊 Foxgirl Random",
  nekosia: "foxgirl",
  fallback: "waifu",
  color: "#ff8c00",
});
