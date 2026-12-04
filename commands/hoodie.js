const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "hoodie",
  description: "Kirim gambar anime hoodie random dari Nekosia",
  title: "🧥 Anime Hoodie Random",
  nekosia: "hoodie",
  fallback: "waifu",
  color: "#32cd32",
});
