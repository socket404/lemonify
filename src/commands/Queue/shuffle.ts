import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "shuffle",
    cooldown: { user: 3, guild: 0 },
  category: "Queue",
  description: "Shuffle the queue.",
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

    player.queue.shuffle();
    player.set("shuffle", true);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const emojiId = client.emoji.shuffle.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, "**Queue Shuffled**", "greentick");
  },

  run: async (client: any, interaction: any) => {
    

    const player = interaction.client.manager.get(interaction.guildId);

    player.queue.shuffle();
    player.set("shuffle", true);
    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    return sendSuccess(interaction, "**Shuffled the queue.**", "greentick");
  }
};
