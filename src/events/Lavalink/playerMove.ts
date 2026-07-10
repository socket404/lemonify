import { EmbedBuilder, TextChannel } from "discord.js";
import Lemonify from "../../structures/Client";
import { KazagumoPlayer } from "kazagumo";
import { safeDestroy } from "../../utils/functions";

export default async (client: Lemonify, player: KazagumoPlayer, state: string, channels: any) => {
  const guild = client.guilds.cache.get(player.guildId);
  if (!guild) return;
  
  const textChannelId = player.textId;
  const channel = textChannelId ? guild.channels.cache.get(textChannelId) as TextChannel : null;
  
  if (state === "LEFT") {
    if (!player) return;
    await safeDestroy(client, player);
    if (channel && channel.isTextBased()) {
      return channel.send({ 
        embeds: [
          new EmbedBuilder()
            .setColor(`#030303`)
            .setDescription(`I've been disconnected from <#${channels.oldChannelId}>`)
        ]
      });
    }
  } else if (state === "MOVED") {
    player.voiceId = channels.newChannelId;
    if (player.paused) player.pause(false);
  }
};
