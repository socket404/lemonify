import { Message, Client, ApplicationCommandOptionType } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "swap",
    cooldown: { user: 3, guild: 0 },
  aliases: [],
  category: "Queue",
  description: "Swap the position of two songs in the queue.",
  args: true,
  usage: "<song 1> <song 2>",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: Message, args: string[], client: any, prefix: string) => {
    const player = client.manager.get(message.guild.id);

    if (!args[0] || !args[1]) {
      return sendError(message, `Please specify two song positions to swap.\nUsage: \`${prefix}swap <song 1> <song 2>\``);
    }

    const pos1 = Number(args[0]);
    const pos2 = Number(args[1]);

    if (isNaN(pos1) || isNaN(pos2) || pos1 < 1 || pos2 < 1 || pos1 > player.queue.size || pos2 > player.queue.size) {
      return sendError(message, `Invalid position(s). Total songs in queue: **${player.queue.size}**.`);
    }

    if (pos1 === pos2) {
      return sendError(message, "You cannot swap a song with itself.");
    }

    const index1 = pos1 - 1;
    const index2 = pos2 - 1;

    const track1 = player.queue[index1];
    const track2 = player.queue[index2];

    player.queue[index1] = track2;
    player.queue[index2] = track1;

    const emojiId = client.emoji.queue.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `Swapped **[${track1.title}](${track1.uri})** with **[${track2.title}](${track2.uri})**.`, "greentick");
  },
  options: [
    {
      name: "song1",
      description: "First song position.",
      required: true,
      type: ApplicationCommandOptionType.Number,
    },
    {
      name: "song2",
      description: "Second song position.",
      required: true,
      type: ApplicationCommandOptionType.Number,
    }
  ],

  run: async (client: any, interaction: any, prefix: any) => {
    

    const pos1 = interaction.options.getNumber("song1");
    const pos2 = interaction.options.getNumber("song2");
    const player = interaction.client.manager.get(interaction.guildId);

    if (isNaN(pos1) || isNaN(pos2) || pos1 < 1 || pos2 < 1 || pos1 > player.queue.size || pos2 > player.queue.size) {
      return sendError(interaction, `Invalid position(s). Total songs in queue: **${player.queue.size}**.`);
    }

    if (pos1 === pos2) {
      return sendError(interaction, "You cannot swap a song with itself.");
    }

    const index1 = pos1 - 1;
    const index2 = pos2 - 1;

    const track1 = player.queue[index1];
    const track2 = player.queue[index2];

    player.queue[index1] = track2;
    player.queue[index2] = track1;

    return sendSuccess(interaction, `Swapped **[${track1.title}](${track1.uri})** with **[${track2.title}](${track2.uri})**.`, "greentick");
  }
};
