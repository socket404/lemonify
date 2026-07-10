import { ApplicationCommandOptionType } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "skipto",
    cooldown: { user: 3, guild: 0 },
  aliases: ["jump"],
  category: "Playback",
  description: "Skip to a specific song.",
  args: true,
  usage: "<song # in queue>",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);
    const position = Number(args[0]);

    if (!position || position < 1 || position > player.queue.size) {
      return sendError(message, `Invalid song number.\nUsage: \`${prefix}skipto\` <song # in queue>`);
    }

    if (position > 1) {
        player.queue.splice(0, position - 1);
    }
    player.stop();

    const emojiId = client.emoji.skip.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `**Skipped to song #${position}**`, "greentick");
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
    
    
    const args = interaction.options.getNumber("number");
    const player = interaction.client.manager.get(interaction.guildId);

    const position = Number(args);

    if (!position || position < 1 || position > player.queue.size) {
      return sendError(interaction, `Invalid song number.\nUsage: \`/skipto\` <song # in queue>`);
    }

    if (position > 1) {
        player.queue.splice(0, position - 1);
    }
    player.stop();

    return sendSuccess(interaction, `**Skipped to song #${position}**`, "greentick");
  }
};
