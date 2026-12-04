const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "awoo",
  description: "Kirim gambar wolfgirl/awoo random dari Nekosia",
  title: "🐺 Awoo/Wolfgirl Random",
  nekosia: "wolfgirl",
  fallback: "awoo",
  color: "#ff69b4",
});
