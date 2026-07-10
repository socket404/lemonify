import { sendSuccess } from "../../utils/responseHelper";

export default {
  name: "clearqueue",
    cooldown: { user: 3, guild: 0 },
  aliases: ["cq", "clear"],
  category: "Queue",
  description: "Removes all tracks from the queue and stop the player.",
  args: false,
  usage: "<Number of song in queue>",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = message.client.manager.get(message.guild.id);

    player.queue.clear();

    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const emojiId = client.emoji.queue.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, "**Successfully Removed All Songs From Queue**", "greentick");
  },

  run: async (client: any, interaction: any) => {
    
    
    let player = interaction.client.manager.get(interaction.guildId);

    player.queue.clear();

    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    return sendSuccess(interaction, "**Removed all songs from the queue.**", "greentick");
  }
};
