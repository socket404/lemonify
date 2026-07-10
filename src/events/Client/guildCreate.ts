import { ChannelType, Guild, TextChannel } from "discord.js";
import moment from "moment";
import Lemonify from "../../structures/Client";

export default {
  name: "guildCreate",
  run: async (client: Lemonify, guild: Guild) => {
    let ownerTag = "Unknown Owner";
    let ownerId = guild.ownerId;
    try {
      const own = await guild.fetchOwner();
      if (own) {
        ownerTag = own.user.tag;
        ownerId = own.id;
      }
    } catch (err) {}

    let text: TextChannel | undefined;
    guild.channels.cache.forEach(c => {
      if (c.type === ChannelType.GuildText && !text) text = c as TextChannel;
    });

    let inviteCode = "No invite could be created (Missing Permissions)";
    try {
      if (text) {
        const invite = await text.createInvite({ reason: `For ${client.user?.tag} Developer(s)`, maxAge: 0 });
        if (invite) inviteCode = `[Here is ${guild.name} invite ](https://discord.gg/${invite.code})`;
      }
    } catch (err) {}

    if (client.webhookLogger) {
      client.webhookLogger.sendGuildLog(
        "Bot Added to Server",
        "",
        "join",
        [
          { name: 'Name', value: `\`${guild.name}\``, inline: true },
          { name: 'ID', value: `\`${guild.id}\``, inline: true },
          { name: 'Owner', value: `\`${ownerTag}\` (${ownerId})`, inline: false },
          { name: 'Member Count', value: `\`${guild.memberCount}\` Members`, inline: true },
          { name: 'Creation Date', value: `\`${moment.utc(guild.createdAt).format('DD/MMM/YYYY')}\``, inline: true },
          { name: 'Guild Invite', value: inviteCode, inline: false },
          { name: `${client.user?.username}'s Server Count`, value: `\`${client.guilds.cache.size}\` Servers`, inline: false }
        ],
        guild.iconURL({ size: 1024 }) || null
      );
    }
  }
};






