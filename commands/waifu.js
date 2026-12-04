const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "waifu",
  description: "Kirim gambar waifu random",
  title: "🌸 Waifu Random",
  nekosia: "cute?additionalTags=girl",
  fallback: "waifu",
  color: "#ff69b4",
});
