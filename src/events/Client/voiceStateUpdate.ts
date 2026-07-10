import { VoiceState, EmbedBuilder } from "discord.js";
import Lemonify from "../../structures/Client";
import { DisconnectReason } from "../../structures/DisconnectReason";

export function startIdleTimeout(client: Lemonify, player: any) {
  // Guard against duplicate timers/tokens
  if (player.idleTimeout || player.idleToken) return;

  const token = Symbol();
  player.idleToken = token;

  // Immediately pause the player to save bandwidth
  player.pause(true);
  player.wasPausedByIdle = true;

  // STAGE 1: Wait 10 seconds to issue a warning
  player.idleTimeout = setTimeout(async () => {
    // Invalidate raced/cancelled timeouts
    if (token !== player.idleToken) return;

    const guild = client.guilds.cache.get(player.guildId);
    if (!guild) return;

    const vc = guild.channels.cache.get(player.voiceChannel);
    const humans = (vc?.members as any)?.filter((m: any) => !m.user.bot) || [];
    if (humans.size > 0) return; // Someone returned right before timeout fired

    // Send Idle Warning Message
    let warningMsg: any = null;
    if (player.textChannel) {
      const channel = client.channels.cache.get(player.textChannel);
      if (channel && channel.isTextBased()) {
        warningMsg = await (channel as any).send({
          components: [{
            type: 17,
            components: [{
              type: 10,
              content: `⚠️ | **Idle VC Detected**\nThe voice channel is empty. I will automatically disconnect in **50 seconds** if no one returns.`
            }]
          }],
          flags: 32768
        }).catch((e: any) => console.log("Idle Warning Error:", e));
        
        // Save it to the player so we can delete it if someone rejoins!
        player.idleWarningMessage = warningMsg;
      }
    }

    // STAGE 2: Wait the remaining 50 seconds to disconnect
    player.idleTimeout = setTimeout(async () => {
      if (token !== player.idleToken) return;

      const humansCheck2 = (vc?.members as any)?.filter((m: any) => !m.user.bot) || [];
      if (humansCheck2.size > 0) {
        if (warningMsg) warningMsg.delete().catch(() => {});
        return;
      }

      // Send Final Disconnect Message
      if (player.textChannel) {
        const channel = client.channels.cache.get(player.textChannel);
        if (channel && channel.isTextBased()) {
          const payload = {
            components: [{
              type: 17,
              components: [{
                type: 10,
                content: `${client.emoji.playlist || "🎵"} | **Disconnected**\nI left the voice channel due to prolonged inactivity.`
              }]
            }],
            flags: 32768
          };

          if (warningMsg) {
            await warningMsg.edit(payload).catch(() => {});
          } else {
            await (channel as any).send(payload).catch(() => {});
          }
        }
      }

      // Cleanup
      if (player.idleTimeout) clearTimeout(player.idleTimeout);
      player.idleTimeout = null;
      player.idleToken = null;
      player.wasPausedByIdle = false;

      // Secure destroy to prevent "Player is already disconnected" errors
      if (player.state !== "DESTROYED" && player.state !== "DISCONNECTED") {
        try {
          await player.destroy();
        } catch (e) {
          // Safely swallow already disconnected errors
        }
      }
    }, 50000);

  }, 10000);
}

export default {
  name: "voiceStateUpdate",
  run: async (client: Lemonify, oldState: VoiceState, newState: VoiceState) => {
    // Ignore irrelevant events (mute, deafen, self-updates inside same channel)
    if (oldState.channelId === newState.channelId) return;

    const guild = newState.guild;
    const player = client.manager.get(guild.id) as any;
    if (!player) return;

    // Ignore 24/7 Mode
    if (player.twentyFourSeven) return;

    // Reset idle timeout if the bot itself was moved to a new channel
    if (newState.id === client.user?.id) {
      if (player.idleTimeout) {
        clearTimeout(player.idleTimeout);
        player.idleTimeout = null;
      }
      player.idleToken = null;
      player.wasPausedByIdle = false;

      // Voice Logging System
      if (client.webhookLogger) {
        const guild = newState.guild;
        if (!oldState.channelId && newState.channelId) {
          client.webhookLogger.sendVoiceLog(
            "Bot Joined Voice Channel",
            `Connected to <#${newState.channelId}> in **${guild.name}**`,
            "join"
          );
        } else if (oldState.channelId && !newState.channelId) {
          client.webhookLogger.sendVoiceLog(
            "Bot Left Voice Channel",
            `Disconnected from <#${oldState.channelId}> in **${guild.name}**`,
            "leave"
          );
        } else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
          client.webhookLogger.sendVoiceLog(
            "Bot Moved Voice Channel",
            `Moved from <#${oldState.channelId}> to <#${newState.channelId}> in **${guild.name}**`,
            "move"
          );
        }
      }

      // Handle manual disconnect by admin securely
      if (!newState.channelId) {
        if (!client.disconnectReasons.has(guild.id)) {
          client.disconnectReasons.set(guild.id, DisconnectReason.BOT_KICKED);
        }
        if (player.state !== "DESTROYED" && player.state !== "DISCONNECTED") {
          try {
            player.destroy();
          } catch (e) {}
        }
        return;
      }
    }

    // Ignore events outside the player's VC
    if (oldState.channelId !== player.voiceChannel && newState.channelId !== player.voiceChannel) return;

    const voiceChannel = guild.channels.cache.get(player.voiceChannel);
    if (!voiceChannel) return;

    const humanMembers = (voiceChannel.members as any).filter((m: any) => !m.user.bot);

    if (humanMembers.size > 0) {
      // CASE 1: Humans Exist - Cancel any active timeout
      if (player.idleTimeout) {
        clearTimeout(player.idleTimeout);
        player.idleTimeout = null;
      }
      player.idleToken = null;

      // Delete the warning message if they returned in time!
      if (player.idleWarningMessage) {
        player.idleWarningMessage.delete().catch(() => {});
        player.idleWarningMessage = null;
      }

      // Resume playback if it was paused by this system
      if (player.wasPausedByIdle && player.paused) {
        player.pause(false);
        player.wasPausedByIdle = false;
        
        // Calculate how long it was paused and add to tracking
        const pauseStart = player.data.get("pauseStartTime");
        if (pauseStart) {
          const pauseDuration = Date.now() - pauseStart;
          const currentTotal = player.data.get("totalPausedTime") || 0;
          player.data.set("totalPausedTime", currentTotal + pauseDuration);
          player.data.set("pauseStartTime", null);
        }
      }
    } else {
      // CASE 2: No Humans Left - Trigger idle countdown and mark pause time
      if (!player.paused && !player.data.get("pauseStartTime")) {
        player.data.set("pauseStartTime", Date.now());
      }
      startIdleTimeout(client, player);
    }
  }
};
