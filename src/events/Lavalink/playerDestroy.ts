import { EmbedBuilder, WebhookClient } from "discord.js";
import { KazagumoPlayer } from "kazagumo";
import { DisconnectReason } from "../../structures/DisconnectReason";
import { Webhooks } from "../../config";
import Lemonify from "../../structures/Client";

export default async (client: Lemonify, player: any) => {
  if (player.nowPlayingMessage) {
    await player.nowPlayingMessage.delete().catch(() => {});
    player.nowPlayingMessage = null;
  }
  player.isUpdating = false;
  player.pendingUpdate = false;

  if (player.idleTimeout) {
    clearTimeout(player.idleTimeout);
  }
  player.idleTimeout = null;
  player.idleToken = null;
  player.wasPausedByIdle = false;

  // Session Deletion


  if (client.webhookLogger) {
    const server = client.guilds.cache.get(player.guildId);
    const serverName = server ? server.name : "Unknown Server";
    client.webhookLogger.sendMusicLog(
      "Player Destroyed",
      `A music player was successfully destroyed.`,
      [
        { name: "Server", value: `${serverName} (${player.guildId})`, inline: false },
        { name: "Voice Channel", value: player.voiceId ? `<#${player.voiceId}>` : "Unknown", inline: true }
      ]
    );
  }

  client.logger.log(`Player has been destroyed in ${player.guildId}`, "log");

  // Check whether the destruction was intentionally triggered
  const reason = client.disconnectReasons.get(player.guildId) || DisconnectReason.UNKNOWN;
  client.disconnectReasons.delete(player.guildId);

  if (reason === DisconnectReason.MANUAL || reason === DisconnectReason.BOT_KICKED) {
    return;
  }

  const twentyFourSeven = await client.twentyFourSevenManager.getConfig(player.guildId);

  if (twentyFourSeven && twentyFourSeven.isEnabled && twentyFourSeven.voiceChannel && twentyFourSeven.textChannel) {
    await client.twentyFourSevenManager.autoConnect(
      player.guildId,
      twentyFourSeven.voiceChannel!,
      twentyFourSeven.textChannel!
    );
    return;
  }

};
