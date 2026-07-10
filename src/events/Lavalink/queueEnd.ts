import { sendInfo } from "../../utils/responseHelper";
import Lemonify from "../../structures/Client";
import { safeDestroy } from "../../utils/functions";

export default async (client: Lemonify, player: any) => {
  const invite = client.config.links.invite;

  if (player.textChannel) {
    const guild = client.guilds.cache.get(player.guildId);
    const channel = guild?.channels.cache.get(player.textChannel) as any;
    if (channel && channel.isTextBased() && !player.isRejoining) {
      const gtick = client.emoji.greentick || "✅";
      sendInfo({ channel, client }, `${gtick} | The music queue has finished. Enjoying the bot? Consider [inviting me to your server](${invite})!`, false).catch((e: any) => client.logger.log(`Failed to send queue end msg: ${e}`, "error"));
    }
  }

  if (player.nowPlayingMessage) {
    await player.nowPlayingMessage.delete().catch(() => {});
    player.nowPlayingMessage = null;
  }
  player.isUpdating = false;
  player.pendingUpdate = false;

  if (!player.twentyFourSeven) {
    const disconnectTimer = setTimeout(async () => {
      // Double check that no new tracks were added during the timeout
      if (!player.queue.current && !player.playing) {
        await safeDestroy(client, player);
      }
    }, 15000); // 15 seconds standby timer
    player.data.set("disconnectTimer", disconnectTimer);
  } else {
    await player.stop();
  }
};
