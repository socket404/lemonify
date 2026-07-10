import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";
import { buildPagination } from "../../utils/ComponentHandler";
import moment from "moment";
require("moment-duration-format");

export default {
  name: "history",
    cooldown: { user: 3, guild: 0 },
  category: "Queue",
  description: "View the previously played tracks in the current server session.",
  args: false,
  usage: "",
  owner: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const player = client.manager.get(message.guild.id);
    if (!player) {
      return message.reply("There is no active music session in this server.");
    }

    const previousTracks = player.queue.previous;
    if (!previousTracks || previousTracks.length === 0) {
      return message.reply("No tracks have been played in this session yet!");
    }

    // Pagination setup
    const tracksPerPage = 10;
    const pages = Math.ceil(previousTracks.length / tracksPerPage);

    // Helper to generate V2 Container
    const generateHistoryContainer = (pageIndex: number) => {
      const start = pageIndex * tracksPerPage;
      const end = start + tracksPerPage;
      const tracks = previousTracks.slice(start, end);

      let historyText = `### ${client.emoji.playlist || "📜"} Session History\nBelow are the tracks previously played during this voice session.\n\n`;

      tracks.forEach((track: any, index: number) => {
        const trackNum = start + index + 1;
        const duration = track.isStream ? "LIVE" : (moment.duration(track.length) as any).format("hh:mm:ss", { trim: false });
        // Format track title (clean escape characters)
        const title = track.title.length > 50 ? track.title.substring(0, 50) + "..." : track.title;
        historyText += `**${trackNum}.** [${title}](${track.uri}) \`[${duration}]\`\n`;
      });

      historyText += `\n-# Page ${pageIndex + 1} of ${pages} | Total History: ${previousTracks.length} tracks`;

      return {
        type: 17, // V2 Container
        components: [
          {
            type: 10, // Text Display
            content: historyText
          }
        ]
      };
    };

    // Helper to generate pagination buttons
    const generateButtons = (pageIndex: number) => {
      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("hist_prev")
          .setEmoji(client.emoji.prev_page || "⏮️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === 0),
        new ButtonBuilder()
          .setCustomId("hist_close")
          .setEmoji(client.emoji.stop_button || "⏹️")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("hist_next")
          .setEmoji(client.emoji.next_page || "⏭️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === pages - 1)
      );
    };

    const getPage = (p: number) => ({
      components: [generateHistoryContainer(p) as any, generateButtons(p)]
    });

    if (pages <= 1) {
      return message.reply({ ...getPage(0), flags: 32768 });
    }

    await buildPagination(message, getPage, pages, message.author.id, 120000);
  },

  run: async (client: any, interaction: any) => {
    
    try {
      const player = client.manager.get(interaction.guildId);
      if (!player) {
        return interaction.reply("There is no active music session in this server.");
      }

      const previousTracks = player.queue.previous;
      if (!previousTracks || previousTracks.length === 0) {
        return interaction.reply("No tracks have been played in this session yet!");
      }

      const tracksPerPage = 10;
      const pages = Math.ceil(previousTracks.length / tracksPerPage);

      const generateHistoryContainer = (pageIndex: number) => {
        const start = pageIndex * tracksPerPage;
        const end = start + tracksPerPage;
        const tracks = previousTracks.slice(start, end);

        let historyText = `### ${client.emoji.playlist || "📜"} Session History\nBelow are the tracks previously played during this voice session.\n\n`;

        tracks.forEach((track: any, index: number) => {
          const trackNum = start + index + 1;
          const duration = track.isStream ? "LIVE" : (moment.duration(track.length) as any).format("hh:mm:ss", { trim: false });
          const title = track.title.length > 50 ? track.title.substring(0, 50) + "..." : track.title;
          historyText += `**${trackNum}.** [${title}](${track.uri}) \`[${duration}]\`\n`;
        });

        historyText += `\n-# Page ${pageIndex + 1} of ${pages} | Total History: ${previousTracks.length} tracks`;

        return {
          type: 17,
          components: [{ type: 10, content: historyText }]
        };
      };

      const generateButtons = (pageIndex: number) => {
        return new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setCustomId("hist_prev").setEmoji(client.emoji.prev_page || "⏮️").setStyle(ButtonStyle.Secondary).setDisabled(pageIndex === 0),
          new ButtonBuilder().setCustomId("hist_close").setEmoji(client.emoji.stop_button || "⏹️").setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId("hist_next").setEmoji(client.emoji.next_page || "⏭️").setStyle(ButtonStyle.Secondary).setDisabled(pageIndex === pages - 1)
        );
      };

      const getPage = (p: number) => ({
        components: [generateHistoryContainer(p) as any, generateButtons(p)]
      });

      if (pages <= 1) {
        return interaction.reply({ ...getPage(0), flags: 32768 });
      }

      await buildPagination(interaction, getPage, pages, interaction.user.id, 120000);
    } catch (e) {
      console.error("[History Slash Error]:", e);
      return interaction.reply("An error occurred while fetching history.");
    }
  }
};
