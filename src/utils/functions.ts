import {
  EmbedBuilder,
} from "discord.js";
import Lemonify from "../structures/Client";
import { DisconnectReason } from "../structures/DisconnectReason";

async function safeDestroy(client: any, player: any, reason: DisconnectReason = DisconnectReason.MANUAL): Promise<void> {
  try {
    if (!player) return;
    if (client.disconnectReasons) client.disconnectReasons.set(player.guildId, reason);
    await player.destroy();
  } catch (e: any) {
    if (e && e.message && (e.message.includes("Player is already disconnected") || e.message.includes("already destroyed"))) {
      // Safely ignore, the player is already gone
      return;
    }
    console.error(`[safeDestroy] Error destroying player for guild ${player.guildId}:`, e);
  } finally {
    try {
      if (client.manager && client.manager.players) {
        client.manager.players.delete(player.guildId);
      }
    } catch (e) {}
  }
}
export { safeDestroy };
