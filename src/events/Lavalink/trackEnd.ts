import Lemonify from "../../structures/Client";
import { KazagumoTrack } from "kazagumo";

export default async (client: Lemonify, player: any, track: KazagumoTrack, playload: any) => {
  const autoplay = player.get("autoplay");
  if (autoplay && player.queue.length === 0) {
    const requester = client.user;
    const identifier = player.queue.current ? player.queue.current.identifier : track.identifier;
    if (!identifier) return;
    const search = `https://www.youtube.com/watch?v=${identifier}&list=RD${identifier}`;
    let res: any;
    try {
      res = await client.manager.search(search, { requester: requester });
    } catch (e) {
      client.logger.log(`Autoplay search error: ${e}`, "error");
    }
    if (res && res.tracks && res.tracks.length > 0) {
      const selectedTrack = res.tracks[Math.floor(Math.random() * res.tracks.length) ?? 0];
      player.queue.add(selectedTrack);
      
      // If the player went IDLE while we were searching (because the queue was empty), restart playback
      if (!player.playing && !player.paused && !player.queue.current) {
        await player.play();
      }
      
      if (client.webhookLogger) {
        client.webhookLogger.sendMusicLog("Autoplay Queued Track", `Autoplay successfully fetched and queued a new track.`, [
          { name: "Server ID", value: `${player.guildId}`, inline: true },
          { name: "Track", value: `[${selectedTrack.title}](${selectedTrack.uri})`, inline: false }
        ]);
      }
    }
  }

  // Global User History Tracking
  try {
    const userId = track.requester && typeof track.requester === 'object' ? (track.requester as any).id : null;
    if (userId) {
      const { prisma } = require("../../db");

      // Calculate EXACT active playtime to prevent exploits
      const startTime = player.data.get("trackStartTime");
      const totalPausedTime = player.data.get("totalPausedTime") || 0;
      
      let exactListenTime = 0;
      if (startTime) {
        // Subtract any time the player spent paused/idle while everyone was gone
        exactListenTime = (Date.now() - startTime) - totalPausedTime;
        
        // Cap the listen time to the track's actual length
        if (exactListenTime > track.length) {
          exactListenTime = track.length;
        }
      }

      await prisma.userHistory.create({
        data: {
          userId: userId,
          trackName: track.title,
          trackUrl: track.uri,
          author: track.author,
          duration: track.length
        }
      });

      if (exactListenTime > 0) {
        await prisma.user.update({
          where: { id: userId },
          data: { playtime: { increment: BigInt(exactListenTime) } }
        });
      }
    }
  } catch (error) {
    client.logger.log(`Failed to log track history: ${error}`, "error");
  }

  // Session Persistence

};





