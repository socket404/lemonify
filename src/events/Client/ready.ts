import { ActivityType } from "discord.js";
import Lemonify from "../../structures/Client";

export default {
  name: "clientReady",
  run: async (client: Lemonify) => {
    client.manager.init(client.user?.id || "");

    let prefix = client.prefix;
    client.logger.log(`${client.user?.username} online!`, "ready");
    client.logger.log(`Ready on ${client.guilds.cache.size} servers, for a total of ${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)} users`, "ready");

    client.readyForCommands = true;
    client.logger.log(`Bot is fully recovered and accepting commands!`, "ready");
    
    if (client.webhookLogger) {
      client.webhookLogger.sendActivityLog("Bot Started", "Lemonify has successfully booted up and is fully ready to accept commands.", "ok", [
        { name: "Servers", value: `${client.guilds.cache.size}`, inline: true },
        { name: "Users", value: `${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)}`, inline: true }
      ]);
    }

    let statuses = [`${prefix}help | Lemonify</3`];
    setInterval(function() {
      let status = statuses[Math.floor(Math.random() * statuses.length)];
      client.user?.setActivity(status, { type: ActivityType.Listening });
    }, 10000);

    // Global 30-second progress bar and idle check worker
    setInterval(() => {
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      const { startIdleTimeout } = require("./voiceStateUpdate");

      for (const p of client.manager.players.values()) {
        const player = p as any;

        // 1. Progress Bar Update Check
        if (player.playing && !player.paused && player.nowPlayingMessage) {
          const timeSinceLastUpdate = Date.now() - (player.lastCardUpdate || 0);
          if (timeSinceLastUpdate >= 28000) {
            queueUpdate(client, player).catch(() => {});
          }
        }

        // 2. Inactivity/Idle Check (Safety Worker)
        if (!player.twentyFourSeven && !player.idleTimeout && !player.idleToken) {
          const guild = client.guilds.cache.get(player.guildId);
          if (guild) {
            const voiceChannel = guild.channels.cache.get(player.voiceChannel);
            if (voiceChannel) {
              const humanMembers = (voiceChannel.members as any).filter((m: any) => !m.user.bot);
              if (humanMembers.size === 0) {
                startIdleTimeout(client, player);
              }
            }
          }
        }
      }
    }, 30000);
  }
};
