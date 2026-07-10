import { AuditLogEvent } from "discord.js";
import moment from "moment";

export default {
  name: "guildDelete",
  run: async (client: any, guild: any) => {
    let ownerTag = "Unknown Owner";
    let ownerId = guild.ownerId;
    try {
      const own = await guild.fetchOwner();
      if (own) {
        ownerTag = own.user.tag;
        ownerId = own.id;
      }
    } catch (err) {}

    const forcedInfo = client.forcedLeaveReason;
    let leftByOwner = false;
    let leaveReason = "N/A";
    let operator = "System";

    if (forcedInfo && forcedInfo.guildId === guild.id) {
      leftByOwner = true;
      leaveReason = forcedInfo.reason;
      operator = forcedInfo.operator;
      // Clear the temporary reference
      client.forcedLeaveReason = null;
    }

    if (!leftByOwner && guild.members?.me?.permissions?.has('ViewAuditLog')) {
      try {
        const auditLogs = await guild.fetchAuditLogs({ type: AuditLogEvent.MemberKick, limit: 1 });
        const kickLog = auditLogs.entries.first();
        if (kickLog && kickLog.target?.id === client.user.id) {
           const executor = kickLog.executor;
           if (executor) {
              operator = executor.id === ownerId ? `Server Owner (${executor.tag})` : `Admin (${executor.tag})`;
              leftByOwner = true;
              leaveReason = kickLog.reason || "No reason provided in audit log";
           }
        }
      } catch (err) {}
    }

    if (client.webhookLogger) {
      client.webhookLogger.sendGuildLog(
        "Bot Removed from Server",
        "",
        "leave",
        [
          { name: 'Name', value: `\`${guild.name}\``, inline: true },
          { name: 'ID', value: `\`${guild.id}\``, inline: true },
          { name: 'Owner', value: `\`${ownerTag}\` (${ownerId})`, inline: false },
          { name: 'Member Count', value: `\`${guild.memberCount}\` Members`, inline: true },
          { name: 'Creation Date', value: `\`${moment.utc(guild.createdAt).format('DD/MMM/YYYY')}\``, inline: true },
          { name: 'Left Method', value: leftByOwner ? `🚨 **Kicked by ${operator}**` : `🚪 Standard leave`, inline: false },
          { name: 'Leave Reason', value: `\`${leaveReason}\``, inline: false },
          { name: `${client.user.username}'s Server Count`, value: `\`${client.guilds.cache.size}\` Servers`, inline: false }
        ],
        guild.iconURL({ size: 1024 }) || null
      );
    }
  }
};






