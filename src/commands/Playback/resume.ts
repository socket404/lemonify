import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "resume",
    cooldown: { user: 3, guild: 0 },
  aliases: ["r"],
  category: "Playback",
  description: "Resume playing music.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);

    if (!player.paused) {
        return sendError(message, "The music is already resumed.");
    }

    player.pause(false);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const emojiId = client.emoji.resume.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    const song = player.queue.current;
    return sendSuccess(message, `**Resumed**\n**[${song.title}](${song.uri})**`, "greentick");
  },

  run: async (client: any, interaction: any) => {
    

    const player = interaction.client.manager.get(interaction.guildId);

    if (!player.paused) {
      return sendError(interaction, "The music is already resumed.");
    }

    player.pause(false);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const song = player.queue.current;
    return sendSuccess(interaction, `**Resumed**\n**[${song.title}](${song.uri})**`, "greentick");
  }
};
