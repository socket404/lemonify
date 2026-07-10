import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
    name: "pause",
    cooldown: { user: 3, guild: 0 },
    category: "Playback",
    description: "Pauses the music currently playing.",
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

    if (player.paused) {
        return sendError(message, "The music is already paused.");
    }

    player.pause(true);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const song = player.queue.current;
    return sendSuccess(message, `**Paused**\n[${song.title}](${song.uri})`, "greentick");
  },

  run: async (client: any, interaction: any) => {
    
    const player = interaction.client.manager.get(interaction.guildId);

    if (player.paused) {
      return sendError(interaction, "The music is already paused.");
    }

    player.pause(true);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const song = player.queue.current;
    return sendSuccess(interaction, `**Paused**\n[${song.title}](${song.uri})`, "greentick");
  }
};
