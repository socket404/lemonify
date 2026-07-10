import { Message, Client } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "mute",
    cooldown: { user: 3, guild: 0 },
  aliases: [],
  category: "Session",
  description: "Mutes the music player.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: Message, args: string[], client: any, prefix: string) => {
    const player = client.manager.get(message.guild.id);

    if (player.volume === 0) {
      return sendError(message, "The music player is already muted.");
    }

    player.set("preMuteVolume", player.volume);
    player.setVolume(0);

    const emojiId = client.emoji.lowvolume.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, "The music player has been successfully muted.", "lowvolume");
  },

  run: async (client: any, interaction: any) => {
    

    const player = client.manager.get(interaction.guildId);

    if (player.volume === 0) {
      return sendError(interaction, "The music player is already muted.");
    }

    player.set("preMuteVolume", player.volume);
    player.setVolume(0);

    return sendSuccess(interaction, "The music player has been successfully muted.", "lowvolume");
  }
};
