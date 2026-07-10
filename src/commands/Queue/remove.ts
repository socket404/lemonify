import { ApplicationCommandOptionType } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "remove",
    cooldown: { user: 3, guild: 0 },
  aliases: ["rem"],
  category: "Queue",
  description: "Removes a song from the queue.",
  args: true,
  usage: "<song # in queue>",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const player = message.client.manager.get(message.guild.id);
    const songNum = Number(args[0]);

    if (isNaN(songNum) || songNum < 1 || songNum > player.queue.size) {
      return sendError(message, `Invalid song number. Total songs: **${player.queue.size}**.\nUsage: \`${prefix}remove <song # in queue>\``);
    }

    const position = songNum - 1;
    const song = player.queue[position];
    player.queue.remove(position);

    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    const emojiId = client.emoji.remove.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `**Removed song**\n[${song.title}](${song.uri})`, "greentick");
  },
  options: [
    {
      name: "number",
      description: "Song number in queue.",
      required: true,
      type: ApplicationCommandOptionType.Number,
    }
  ],

  run: async (client: any, interaction: any, prefix: any) => {
    

    const songNum = interaction.options.getNumber("number");
    const player = interaction.client.manager.get(interaction.guildId);

    if (isNaN(songNum) || songNum < 1 || songNum > player.queue.size) {
      return sendError(interaction, `Invalid song number. Total songs: **${player.queue.size}**.\nUsage: \`/remove <song # in queue>\``);
    }

    const position = songNum - 1;
    const song = player.queue[position];
    player.queue.remove(position);

    const { queueUpdate } = require("../../utils/playerUpdateManager");
    queueUpdate(client, player).catch(() => {});

    return sendSuccess(interaction, `**Removed song**\n[${song.title}](${song.uri})`, "greentick");
  }
};
