import { PermissionFlagsBits, GuildChannel } from "discord.js";
import { prisma } from "../db";
import Lemonify from "./Client";
import { logError } from "../utils/errorLogger";

export class TwentyFourSevenManager {
  private client: Lemonify;

  constructor(client: Lemonify) {
    this.client = client;
  }

  /**
   * Fetch database 24/7 settings for a guild safely
   */
  async getConfig(guildId: string) {
    return await this.client.cacheManager.get247(guildId);
  }

  /**
   * Toggle 24/7 settings in database and return status
   */
  async toggle(guildId: string, isEnabled: boolean, voiceChannelId: string | null, textChannelId: string | null) {
    try {
      const data = await this.getConfig(guildId);
      let updatedData;
      if (!data) {
        updatedData = await prisma.twentyFourSeven.create({
          data: {
            guildId,
            isEnabled,
            voiceChannel: voiceChannelId,
            textChannel: textChannelId,
          }
        });
      } else {
        updatedData = await prisma.twentyFourSeven.update({
          where: { guildId },
          data: {
            isEnabled,
            voiceChannel: voiceChannelId,
            textChannel: textChannelId,
          }
        });
      }
      this.client.cacheManager.set247(guildId, updatedData);
      return { success: true };
    } catch (error: any) {
      await logError(this.client, error, "TwentyFourSevenManager Toggle Failed", "Lavalink Error");
      return { success: false, message: "Database update failed." };
    }
  }

  /**
   * Check if channels exist and bot has required permissions.
   * If validation fails, automatically remove the 24/7 database entry immediately.
   */
  async checkChannels(guildId: string, voiceChannelId: string, textChannelId: string): Promise<boolean> {
    try {
      const guild = await this.client.guilds.fetch(guildId).catch(() => null);
      if (!guild) {
        await this.removeConfig(guildId);
        return false;
      }

      const voiceChannel = await guild.channels.fetch(voiceChannelId).catch(() => null);
      const textChannel = await guild.channels.fetch(textChannelId).catch(() => null);

      // If either channel is missing (deleted), clean up the database entry immediately.
      if (!voiceChannel || !textChannel) {
        this.client.logger.log(`24/7 channel(s) deleted in guild ${guildId}. Removing database configuration.`, "warn");
        await this.removeConfig(guildId);
        return false;
      }

      // Check bot permissions in voice channel
      const me = guild.members.me || await guild.members.fetch(this.client.user!.id).catch(() => null);
      if (!me) {
        await this.removeConfig(guildId);
        return false;
      }

      const permissions = (voiceChannel as any).permissionsFor(me);
      if (
        !permissions?.has(PermissionFlagsBits.ViewChannel) ||
        !permissions?.has(PermissionFlagsBits.Connect) ||
        !permissions?.has(PermissionFlagsBits.Speak)
      ) {
        this.client.logger.log(`24/7 permission validation failed in voice channel ${voiceChannelId} in guild ${guildId}. Removing database configuration.`, "warn");
        await this.removeConfig(guildId);
        return false;
      }

      return true;
    } catch (error: any) {
      await logError(this.client, error, `TwentyFourSevenManager CheckChannels Failed [Guild: ${guildId}]`, "Lavalink Error");
      return false;
    }
  }

  /**
   * Safely instantiate the player and connect it.
   * Implements exponential backoff reconnect attempt protection (limits up to 60 seconds).
   */
  async autoConnect(guildId: string, voiceChannelId: string, textChannelId: string): Promise<void> {
    const attemptInfo = this.client.reconnectAttempts.get(guildId) || { count: 0, timestamp: 0 };
    // Exponential backoff: 2.5s, 4s, 8s, 16s, 32s, 60s max
    const delay = attemptInfo.count === 0 ? 2500 : Math.min(2000 * Math.pow(2, attemptInfo.count), 60000);

    setTimeout(async () => {
      // Channel & Permission Validation
      const isValid = await this.checkChannels(guildId, voiceChannelId, textChannelId);
      if (!isValid) return;

      let player = this.client.manager.players.get(guildId);
      try {
        if (player) {
          this.client.disconnectReasons.set(guildId, require("./DisconnectReason").DisconnectReason.UNKNOWN);
          await player.destroy().catch(() => {});
          player = null;
        }

        player = await this.client.manager.create({
          guild: guildId,
          voiceChannel: voiceChannelId,
          textChannel: textChannelId,
          selfDeafen: true,
          selfMute: false,
        });

        if (player && (player.state as any) !== "CONNECTED") {
          await player.connect();
        }

        if (player) {
          // @ts-ignore
          player.twentyFourSeven = true;
          this.client.reconnectAttempts.delete(guildId); // Reset cooldown on successful connection
          this.client.logger.log(`Successfully auto-connected 24/7 player for guild ${guildId}`, "log");
          if (this.client.webhookLogger) {
            const guildObj = await this.client.guilds.fetch(guildId).catch(() => null);
            this.client.webhookLogger.sendVoiceLog(
               "Player Recovered (24/7 System)",
               `Successfully restored connection to <#${voiceChannelId}> in **${guildObj?.name || "Unknown Server"}**`,
               "recover"
            );
          }
          return;
        }
      } catch (error: any) {
        await logError(this.client, error, `TwentyFourSeven AutoConnect Failed [Guild: ${guildId}]`, "Lavalink Error");
        if (player) {
          try {
            this.client.disconnectReasons.set(guildId, require("./DisconnectReason").DisconnectReason.UNKNOWN);
            await player.destroy().catch(() => {});
          } catch (e) {}
        }
        // Increment attempt counter for next time
        this.client.reconnectAttempts.set(guildId, { count: attemptInfo.count + 1, timestamp: Date.now() });
      }
    }, delay);
  }

  /**
   * Loop through all enabled 24/7 entries and trigger autoConnect
   */
  async reconnectAll() {
    try {
      const data = await prisma.twentyFourSeven.findMany({
        where: { isEnabled: true }
      });

      if (!data || data.length === 0) return;

      this.client.logger.log(`Attempting to restore 24/7 players for ${data.length} guilds...`, "ready");
      for (const entry of data) {
        if (entry.voiceChannel && entry.textChannel) {
          await this.autoConnect(entry.guildId, entry.voiceChannel, entry.textChannel);
        }
      }
    } catch (error: any) {
      await logError(this.client, error, "TwentyFourSevenManager ReconnectAll Prisma Error", "Database Error");
    }
  }

  /**
   * Helper to remove database configuration
   */
  private async removeConfig(guildId: string) {
    try {
      await prisma.twentyFourSeven.delete({ where: { guildId } }).catch(() => {});
      this.client.cacheManager.delete247(guildId);
    } catch (e) {
      // Suppress prisma delete errors
    }
  }
}
