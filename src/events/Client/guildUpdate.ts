import { Guild } from "discord.js";
import Lemonify from "../../structures/Client";

export default {
  name: "guildUpdate",
  run: async (client: Lemonify, oldGuild: Guild, newGuild: Guild) => {
    // 1. Check for Renames
    if (oldGuild.name !== newGuild.name) {
      if (client.webhookLogger) {
        client.webhookLogger.sendGuildLog(
          "Guild Renamed",
          `Server \`${oldGuild.id}\` changed its name.`,
          "update",
          [
            { name: "Old Name", value: `\`${oldGuild.name}\``, inline: true },
            { name: "New Name", value: `\`${newGuild.name}\``, inline: true },
          ],
          newGuild.iconURL({ size: 1024 }) || null
        );
      }
    }

    // 2. Check for Ownership Transfers
    if (oldGuild.ownerId !== newGuild.ownerId) {
      if (client.webhookLogger) {
        let oldOwner = `Unknown (${oldGuild.ownerId})`;
        let newOwner = `Unknown (${newGuild.ownerId})`;
        try {
          const oldO = await client.users.fetch(oldGuild.ownerId);
          if (oldO) oldOwner = `${oldO.tag} (${oldO.id})`;
        } catch(e) {}
        try {
          const newO = await client.users.fetch(newGuild.ownerId);
          if (newO) newOwner = `${newO.tag} (${newO.id})`;
        } catch(e) {}

        client.webhookLogger.sendGuildLog(
          "Guild Owner Changed",
          `Server \`${newGuild.name}\` transferred ownership.`,
          "update",
          [
            { name: "Old Owner", value: `\`${oldOwner}\``, inline: false },
            { name: "New Owner", value: `\`${newOwner}\``, inline: false },
          ],
          newGuild.iconURL({ size: 1024 }) || null
        );
      }
    }
  }
};
