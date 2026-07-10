import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "skip",
    cooldown: { user: 3, guild: 0 },
  aliases: ["s"],
  category: "Playback",
  description: "Skip the song currently playing.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = message.client.manager.get(message.guild.id);
    const song = player.queue.current;
    
    player.stop();

    const emojiId = client.emoji.skip.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    if (player.queue.size > 0) {
      return sendSuccess(message, `**Skipped**\n[${song.title}](${song.uri})`, "greentick");
    } else {
      return sendError(message, "**Playback stopped**\nNo more songs in the queue.");
    }
  },

  run: async (client: any, interaction: any) => {
    const player = interaction.client.manager.get(interaction.guild.id);
    const song = player.queue.current;
    
    player.stop();

    if (player.queue.size > 0) {
      return sendSuccess(interaction, `**Skipped**\n[${song.title}](${song.uri})`, "greentick");
    } else {
      return sendError(interaction, "**Playback stopped**\nNo more songs in the queue.");
    }
  }
};
