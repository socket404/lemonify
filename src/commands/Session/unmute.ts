import { Message, Client } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "unmute",
    cooldown: { user: 3, guild: 0 },
  aliases: [],
  category: "Session",
  description: "Unmutes the music player.",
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

    if (player.volume > 0) {
      return sendError(message, "The music player is not currently muted.");
    }

    const preMuteVolume = player.get("preMuteVolume") ?? 80;
    player.setVolume(preMuteVolume);

    const emojiId = client.emoji.highvolume.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `The music player has been unmuted. Volume restored to **${preMuteVolume}%**.`, "highvolume");
  },

  run: async (client: any, interaction: any) => {
    

    const player = client.manager.get(interaction.guildId);

    if (player.volume > 0) {
      return sendError(interaction, "The music player is not currently muted.");
    }

    const preMuteVolume = player.get("preMuteVolume") ?? 80;
    player.setVolume(preMuteVolume);

    return sendSuccess(interaction, `The music player has been unmuted. Volume restored to **${preMuteVolume}%**.`, "highvolume");
  }
};
