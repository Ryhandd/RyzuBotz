// Helper bersama untuk command gambar anime (neko, waifu, maid, dst).
// Sumber utama nekosia.cat; bila gagal/down, fallback ke waifu.pics (gratis, tanpa API key).

const axios = require("axios");
const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const log = require("./logger");

async function fetchImage(nekosiaPath, fallback) {
  try {
    const res = await axios.get(`https://api.nekosia.cat/api/v1/images/${nekosiaPath}`, { timeout: 10000 });
    const url = res.data?.image?.original?.url;
    if (url) return url;
    throw new Error("respon nekosia tanpa url gambar");
  } catch (e) {
    log.warn("anime", `nekosia gagal (${nekosiaPath}): ${e.message} — fallback waifu.pics/${fallback}`);
    const res = await axios.get(`https://api.waifu.pics/sfw/${fallback}`, { timeout: 10000 });
    if (!res.data?.url) throw new Error("waifu.pics tanpa url gambar");
    return res.data.url;
  }
}

/**
 * Buat command gambar anime.
 * @param {object} o { name, description, title, nekosia, fallback, color? }
 */
function makeImageCommand({ name, description, title, nekosia, fallback = "waifu", color = "#ff69b4" }) {
  return {
    name,
    description,
    slashData: new SlashCommandBuilder().setName(name).setDescription(description),
    execute: async ({ message, interaction }) => {
      let loading = null;
      if (interaction) await interaction.deferReply();
      else loading = await message.reply(`🔍 Mengambil gambar ${name}...`).catch(() => null);

      const send = async (payload) => {
        if (interaction) return interaction.editReply(payload);
        if (loading) return loading.edit(typeof payload === "string" ? payload : { content: "", ...payload });
        return message.reply(payload);
      };

      try {
        const imageUrl = await fetchImage(nekosia, fallback);
        const embed = new EmbedBuilder().setTitle(title).setImage(imageUrl).setColor(color).setTimestamp();
        await send({ embeds: [embed] });
      } catch (err) {
        log.error("anime", `${name} gagal:`, err.message);
        await send("❌ Gagal mengambil gambar. Coba lagi sebentar.").catch(() => {});
      }
    },
  };
}

module.exports = { makeImageCommand, fetchImage };
