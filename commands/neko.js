const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "neko",
  description: "Kirim gambar neko random",
  title: "🐱 Neko Random",
  nekosia: "catgirl",
  fallback: "neko",
  color: "#ff69b4",
});
