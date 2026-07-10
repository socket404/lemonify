import { EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  WebhookClient, } from "discord.js";
import { convertTime } from "../../utils/convert";
import { Webhooks } from "../../config";
import { prisma } from "../../db";

import { resolveTrackMetadata } from "../../utils/metadataResolver";

export default async (client: any, player: any, track: any, payload: any) => {
  // Clear any pending disconnect timers
  const disconnectTimer = player.data.get("disconnectTimer");
  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    player.data.delete("disconnectTimer");
  }

  // Globally intercept and fix YouTube metadata before anything else processes it
  await resolveTrackMetadata(track);


  // Session Persistence


  // Increment Track Metrics
  if (client.health) {
    client.health.tracksPlayed++;
  }

  // Track user stats (songsPlayed, playtime, listeningStreak, lastPlayed)
  if (track.requester && track.requester.id) {
    try {
      const uId = track.requester.id;
      const userRecord = await prisma.user.findUnique({ where: { id: uId } });

      let currentStreak = 1;
      const now = new Date();

      if (userRecord) {
        if (userRecord.lastPlayed) {
          const lastPlayedDate = new Date(userRecord.lastPlayed);
          
          const diffTime = Math.abs(now.getTime() - lastPlayedDate.getTime());
          const diffDays = diffTime / (1000 * 60 * 60 * 24);

          const isSameDay = now.toDateString() === lastPlayedDate.toDateString();
          const isYesterday = new Date(now.getTime() - 86400000).toDateString() === lastPlayedDate.toDateString();

          if (isSameDay) {
            currentStreak = userRecord.listeningStreak;
          } else if (isYesterday) {
            currentStreak = userRecord.listeningStreak + 1;
          } else {
            currentStreak = 1;
          }
        }

        await prisma.user.update({
          where: { id: uId },
          data: {
            songsPlayed: { increment: 1 },
            listeningStreak: currentStreak,
            lastPlayed: now
          }
        });
      } else {
        await prisma.user.create({
          data: {
            id: uId,
            songsPlayed: 1,
            playtime: BigInt(0),
            listeningStreak: 1,
            lastPlayed: now
          }
        });
      }
      
      // Store exact start time to prevent playtime exploitation
      player.data.set("trackStartTime", Date.now());

      // Check and award automated badges (music_lover, streak_master)
      try {
        const updatedUser = await prisma.user.findUnique({ where: { id: uId } });
        if (updatedUser) {
          const currentBadges = updatedUser.badges || [];
          const badgesToAward: string[] = [];

          if (updatedUser.songsPlayed >= 500 && !currentBadges.includes("music_lover")) {
            badgesToAward.push("music_lover");
          }
          if (updatedUser.listeningStreak >= 7 && !currentBadges.includes("streak_master")) {
            badgesToAward.push("streak_master");
          }

          if (badgesToAward.length > 0) {
            await prisma.user.update({
              where: { id: uId },
              data: {
                badges: {
                  set: [...currentBadges, ...badgesToAward]
                }
              }
            });
            console.log(`[Badge Auto Grant] Awarded badges ${badgesToAward.join(", ")} to user ${uId}`);
          }
        }
      } catch (badgeErr) {
        console.error("[Badge Auto Grant Error] Failed to auto grant stats badges:", badgeErr);
      }
    } catch (dbErr) {
      console.error("[TrackStart DB Error] Failed to update user stats:", dbErr);
    }
  }

  let guild = client.guilds.cache.get(player.guildId);
  if (!guild) return;

  let channel = guild.channels.cache.get(player.textChannel);
  if (!channel) return;


  try {
    // Always delete the old card and send a new one so it stays at the bottom of chat
    if (player.nowPlayingMessage) {
      await player.nowPlayingMessage.delete().catch(() => {});
      player.nowPlayingMessage = null;
    }
    
    const { generatePlayerCard } = require("../../utils/playerCard");
    const attachment = await generatePlayerCard(client, player, track);
    
    // Add Frictionless Favorite Button
    const favButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`favorite_track_${track.identifier}`)
        .setLabel("Favorite")
        .setEmoji(client.emoji.playlist)
        .setStyle(ButtonStyle.Secondary)
    );

    const nowPlayingMsg = await channel.send({
      files: [attachment],
      components: [favButton as any]
    });
    player.lastCardUpdate = Date.now();
    await player.setNowplayingMessage(nowPlayingMsg);
  } catch (err) {
    console.error("Error handling player card on track start:", err);
  }
};