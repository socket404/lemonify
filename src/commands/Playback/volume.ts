import { ApplicationCommandOptionType } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "volume",
    cooldown: { user: 3, guild: 0 },
  aliases: ["v", "vol"],
  category: "Playback",
  description: "Change the volume of the bot.",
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

    if (!args.length) {
      const volEmoji = player.volume > 50 ? client.emoji.highvolume : client.emoji.lowvolume;
      const emojiId = volEmoji.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      return sendSuccess(message, `The current playback volume is set to **${player.volume}%**.`, player.volume > 50 ? "highvolume" : "lowvolume");
    }

    let targetVolume = player.volume;
    const action = args[0].toLowerCase();

    if (action === "up") {
      targetVolume = Math.min(player.volume + 10, 100);
    } else if (action === "down") {
      targetVolume = Math.max(player.volume - 10, 0);
    } else {
      const volNum = Number(action);
      if (isNaN(volNum) || volNum < 0 || volNum > 100) {
        return sendError(message, `**Invalid Volume!** Please specify a valid volume level between 0 and 100, or use \`up\` / \`down\`.\n> **Usage:** \`${prefix}volume <0-100 | up | down>\``);
      }
      targetVolume = volNum;
    }

    player.setVolume(targetVolume);

    const finalEmoji = targetVolume > 50 ? client.emoji.highvolume : client.emoji.lowvolume;
    const emojiId = finalEmoji.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `The playback volume has been adjusted to **${targetVolume}%**.`, targetVolume > 50 ? "highvolume" : "lowvolume");
  },
  options: [
    {
      name: "value",
      description: "Volume level (0-100), or 'up'/'down' to adjust volume.",
      required: true,
      type: ApplicationCommandOptionType.String,
    }
  ],

  run: async (client: any, interaction: any) => {
    

    const val = interaction.options.getString("value");
    const player = client.manager.get(interaction.guildId);

    let targetVolume = player.volume;
    const action = val.toLowerCase();

    if (action === "up") {
      targetVolume = Math.min(player.volume + 10, 100);
    } else if (action === "down") {
      targetVolume = Math.max(player.volume - 10, 0);
    } else {
      const volNum = Number(action);
      if (isNaN(volNum) || volNum < 0 || volNum > 100) {
        return sendError(interaction, `Please specify a valid volume level between 0 and 100, or use \`up\` / \`down\`.`);
      }
      targetVolume = volNum;
    }

    player.setVolume(targetVolume);
    return sendSuccess(interaction, `The playback volume has been adjusted to **${targetVolume}%**.`, targetVolume > 50 ? "highvolume" : "lowvolume");
  }
};
