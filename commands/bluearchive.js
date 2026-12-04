const { makeImageCommand } = require("../utils/anime");

module.exports = makeImageCommand({
  name: "bluearchive",
  description: "Kirim gambar Blue Archive random dari Nekosia",
  title: "💙 Blue Archive Random",
  nekosia: "blue-archive",
  fallback: "waifu",
  color: "#1e90ff",
});
