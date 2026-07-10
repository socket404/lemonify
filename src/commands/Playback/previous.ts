import { Message, Client } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "previous",
    cooldown: { user: 3, guild: 0 },
  aliases: ["prev"],
  category: "Playback",
  description: "Play the previous track.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: Message, args: string[], client: any, prefix: string) => {
    const player = client.manager.get(message.guild.id);
    const prevTrack = player.queue.previous && player.queue.previous.length > 0 ? player.queue.previous[0] : null;

    if (!prevTrack) {
      return sendError(message, "No previous track found in history.");
    }

    await player.previous();

    const emojiId = client.emoji.previous.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `Successfully skipped to the previous track: **[${prevTrack.title}](${prevTrack.uri})**`, "greentick");
  },

  run: async (client: any, interaction: any) => {
    

    const player = client.manager.get(interaction.guildId);
    const prevTrack = player.queue.previous && player.queue.previous.length > 0 ? player.queue.previous[0] : null;

    if (!prevTrack) {
      return sendError(interaction, "No previous track found in history.");
    }

    await player.previous();

    return sendSuccess(interaction, `Successfully skipped to the previous track: **[${prevTrack.title}](${prevTrack.uri})**`, "greentick");
  }
};
