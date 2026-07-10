import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";
import { prisma } from "../../db";
import moment from "moment";

export default {
  name: "recent",
    cooldown: { user: 5, guild: 0 },
  category: "Profile",
  description: "View your personal global recently played tracks.",
  args: false,
  usage: "",
  owner: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    let userHistory;
    try {
      userHistory = await prisma.userHistory.findMany({
        where: { userId: message.author.id },
        orderBy: { playedAt: 'desc' },
        take: 50
      });
    } catch (e) {
      return message.reply("⏳ The database is currently being updated to support global recent tracks. Please ask the bot owner to run `npx prisma db push`!");
    }

    if (!userHistory || userHistory.length === 0) {
      return message.reply("You haven't played any tracks globally yet!");
    }

    const tracksPerPage = 10;
    const pages = Math.ceil(userHistory.length / tracksPerPage);
    let currentPage = 0;

    const generateRecentContainer = (pageIndex: number) => {
      const start = pageIndex * tracksPerPage;
      const end = start + tracksPerPage;
      const tracks = userHistory.slice(start, end);

      let historyText = `### 🕒 Global Recent Tracks\nYour personal listening history across all servers.\n\n`;

      tracks.forEach((track: any, index: number) => {
        const trackNum = start + index + 1;
        const title = track.trackName.length > 50 ? track.trackName.substring(0, 50) + "..." : track.trackName;
        const author = track.author ? track.author : "Unknown Artist";
        const date = moment(track.playedAt).fromNow();
        historyText += `**${trackNum}.** **${title}**\n-*${author}* • Played ${date}\n\n`;
      });

      historyText += `-# Page ${pageIndex + 1} of ${pages} | Total Fetched: ${userHistory.length} tracks`;

      return {
        type: 17,
        components: [
          {
            type: 10,
            content: historyText
          }
        ]
      };
    };

    const generateButtons = (pageIndex: number) => {
      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("rec_prev")
          .setEmoji(client.emoji.prev_page || "⏮️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === 0),
        new ButtonBuilder()
          .setCustomId("rec_close")
          .setEmoji(client.emoji.stop_button || "⏹️")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("rec_next")
          .setEmoji(client.emoji.next_page || "⏭️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === pages - 1)
      );
    };

    const m = await message.reply({
      content: "",
      components: [generateRecentContainer(currentPage) as any, generateButtons(currentPage)],
      flags: 32768
    });

    if (pages <= 1) return;

    const collector = m.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000
    });

    collector.on("collect", async (interaction: any) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({ content: "This is not your history!", flags: 64 });
      }

      

      if (interaction.customId === "rec_prev" && currentPage > 0) currentPage--;
      if (interaction.customId === "rec_next" && currentPage < pages - 1) currentPage++;
      if (interaction.customId === "rec_close") {
        collector.stop();
        return;
      }

      await interaction.update({
        components: [generateRecentContainer(currentPage) as any, generateButtons(currentPage)]
      });
    });

    collector.on("end", () => {
      const row = generateButtons(currentPage);
      row.components.forEach(c => c.setDisabled(true));
      m.edit({ components: [generateRecentContainer(currentPage) as any, row] }).catch(() => {});
    });
  },

  run: async (client: any, interaction: any) => {
    
    let userHistory;
    try {
      userHistory = await prisma.userHistory.findMany({
        where: { userId: interaction.user.id },
        orderBy: { playedAt: 'desc' },
        take: 50
      });
    } catch (e) {
      return interaction.reply("⏳ The database is currently being updated to support global recent tracks. Please ask the bot owner to run `npx prisma db push`!");
    }

    if (!userHistory || userHistory.length === 0) {
      return interaction.reply("You haven't played any tracks globally yet!");
    }

    const tracksPerPage = 10;
    const pages = Math.ceil(userHistory.length / tracksPerPage);
    let currentPage = 0;

    const generateRecentContainer = (pageIndex: number) => {
      const start = pageIndex * tracksPerPage;
      const end = start + tracksPerPage;
      const tracks = userHistory.slice(start, end);

      let historyText = `### 🕒 Global Recent Tracks\nYour personal listening history across all servers.\n\n`;

      tracks.forEach((track: any, index: number) => {
        const trackNum = start + index + 1;
        const title = track.trackName.length > 50 ? track.trackName.substring(0, 50) + "..." : track.trackName;
        const author = track.author ? track.author : "Unknown Artist";
        const date = moment(track.playedAt).fromNow();
        historyText += `**${trackNum}.** **${title}**\n-*${author}* • Played ${date}\n\n`;
      });

      historyText += `-# Page ${pageIndex + 1} of ${pages} | Total Fetched: ${userHistory.length} tracks`;

      return {
        type: 17,
        components: [
          {
            type: 10,
            content: historyText
          }
        ]
      };
    };

    const generateButtons = (pageIndex: number) => {
      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("rec_prev")
          .setEmoji(client.emoji.prev_page || "⏮️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === 0),
        new ButtonBuilder()
          .setCustomId("rec_close")
          .setEmoji(client.emoji.stop_button || "⏹️")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("rec_next")
          .setEmoji(client.emoji.next_page || "⏭️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === pages - 1)
      );
    };

    const m = await interaction.update({
      content: "",
      components: [generateRecentContainer(currentPage) as any, generateButtons(currentPage)]
    });

    if (pages <= 1) return;

    const collector = m.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000
    });

    collector.on("collect", async (i: any) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({ content: "This is not your history!", flags: 64 });
      }

      

      if (i.customId === "rec_prev" && currentPage > 0) currentPage--;
      if (i.customId === "rec_next" && currentPage < pages - 1) currentPage++;
      if (i.customId === "rec_close") {
        collector.stop();
        return;
      }

      await interaction.update({
        components: [generateRecentContainer(currentPage) as any, generateButtons(currentPage)]
      });
    });

    collector.on("end", () => {
      const row = generateButtons(currentPage);
      row.components.forEach(c => c.setDisabled(true));
      interaction.update({ components: [generateRecentContainer(currentPage) as any, row] }).catch(() => {});
    });
  }
};
