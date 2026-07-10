import { EmbedBuilder, TextChannel } from "discord.js";
import Lemonify from "../../structures/Client";
import { KazagumoPlayer, KazagumoTrack } from "kazagumo";
import { safeDestroy } from "../../utils/functions";

export default async (client: Lemonify, player: KazagumoPlayer, track: KazagumoTrack, payload: any) => {
  const channelId = player.textId;
  const channel = channelId ? client.channels.cache.get(channelId) as TextChannel : null;
  const thing = new EmbedBuilder()
    .setColor("Red")
    .setDescription("❌ Error when loading song! Track is stuck");

  if (channel && channel.isTextBased()) {
    channel.send({ embeds: [thing] }).then(msg => { setTimeout(() => { msg.delete().catch(() => {}) }, 5000) });
  }

  if (client.webhookLogger) {
    client.webhookLogger.sendMusicLog("Track Stuck Event", `Lavalink failed to process a track.`, [
      { name: "Server", value: `${player.guildId}`, inline: true },
      { name: "Track", value: `[${track.title}](${track.uri})`, inline: false }
    ]);
  }

  client.logger.log(`Error when loading song! Track is stuck in [${player.guildId}]`, "error");
  if (!player.voiceId) await safeDestroy(client, player);
};
