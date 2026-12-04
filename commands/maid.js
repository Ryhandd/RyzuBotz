const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "maid",
  description: "Kirim gambar maid random dari Nekosia",
  title: "🧹 Maid Random",
  nekosia: "maid",
  fallback: "waifu",
  color: "#4b0082",
});
