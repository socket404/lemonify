import { ButtonBuilder, ActionRowBuilder, ButtonStyle, ApplicationCommandOptionType, EmbedBuilder } from "discord.js";
import { prisma } from "../../db";

export default {
  name: "blacklist",
  aliases: ["bl"],
  category: "Developer",
  description: "Blacklist management commands.",
  usage: "blacklist <add|remove|list> [args]",
  userPerms: [],
  owner: true,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const subCommand = args.shift();
    const emojibl = client.emoji.blacklist;

    if (subCommand === "add") {
      const userId = args[0];
      const reason = args.slice(1).join(" ") || "No Reason Provided";

      if (!userId) {
        let man1 = new EmbedBuilder()
          .setColor("#FF0000")
          .setDescription(`${emojibl} Please provide a user ID to blacklist.`);
        return message.reply({ embeds: [man1] });
      }

      const existingBlacklist = await prisma.blacklist.findUnique({ where: { userId } });
      if (existingBlacklist) {
        let man1 = new EmbedBuilder()
          .setColor("#FF0000")
          .setDescription(`${emojibl} This user is already blacklisted.`);
        return message.reply({ embeds: [man1] });
      }

      await prisma.blacklist.create({
        data: {
          userId,
          reason,
        }
      });

      const BlacklistEmbed = new EmbedBuilder()
        .setDescription(`User <@${userId}> has been blacklisted. Reason: ${reason}`)
        .setColor("#00ff00");

      if (client.webhookLogger) {
        client.webhookLogger.sendModerationLog(
          "User Blacklisted",
          `A user was added to the bot blacklist.`,
          "red",
          [
            { name: "User ID", value: `\`${userId}\``, inline: true },
            { name: "Reason", value: reason, inline: true },
            { name: "Action By", value: `${message.author.tag} (${message.author.id})`, inline: false }
          ]
        );
      }

      message.reply({
        embeds: [BlacklistEmbed],
      });
    } else if (subCommand === "remove") {
      const arg = args[0];

      if (arg === "all" || arg === "ALL") {
        const result = await prisma.blacklist.deleteMany({});

        const RemoveAllBlacklistEmbed = new EmbedBuilder()
          .setDescription(`Removed ${result.count} blacklisted users from database!`)
          .setColor("#00ff00");

        if (client.webhookLogger) {
          client.webhookLogger.sendModerationLog(
            "Blacklist Cleared",
            `All blacklisted users were removed from the database.`,
            "green",
            [
              { name: "Total Cleared", value: `\`${result.count}\` users`, inline: true },
              { name: "Action By", value: `${message.author.tag} (${message.author.id})`, inline: true }
            ]
          );
        }

        return message.reply({
          embeds: [RemoveAllBlacklistEmbed],
        });
      }

      const userId = args[0];
      if (!userId) return message.reply("Please provide a user ID to remove.");

      const existingBlacklist = await prisma.blacklist.findUnique({ where: { userId } });
      if (!existingBlacklist) {
        let man1 = new EmbedBuilder()
          .setColor("#FF0000")
          .setDescription(`${emojibl} This user is not in the blacklist database!`);
        return message.reply({ embeds: [man1] });
      }

      await prisma.blacklist.delete({ where: { userId } });

      const UnblacklistEmbed = new EmbedBuilder()
        .setDescription(`User <@${userId}> has been removed from the blacklist database!`)
        .setColor("#00ff00");

      if (client.webhookLogger) {
        client.webhookLogger.sendModerationLog(
          "User Unblacklisted",
          `A user was removed from the bot blacklist.`,
          "green",
          [
            { name: "User ID", value: `\`${userId}\``, inline: true },
            { name: "Action By", value: `${message.author.tag} (${message.author.id})`, inline: false }
          ]
        );
      }

      message.reply({
        embeds: [UnblacklistEmbed],
      });
    } else if (subCommand === "list") {
      const blacklistedUsers = await prisma.blacklist.findMany();

      if (blacklistedUsers.length === 0) {
        let man1 = new EmbedBuilder()
          .setColor("#FF0000")
          .setDescription(`${emojibl} There are no blacklisted users.`);
        return message.reply({ embeds: [man1] });
      }

      const users = blacklistedUsers.map((entry) => `<@${entry.userId}> - ${entry.userId} | Reason: ${entry.reason || "No reason provided."}`);

      const pageSize = 10;
      const pages: string[] = [];
      for (let i = 0; i < users.length; i += pageSize) {
        const chunk = users.slice(i, i + pageSize);
        pages.push(chunk.map((u, idx) => `\`${i + idx + 1}.\` ${u}`).join("\n"));
      }

      let page = 0;
      const embedList = new EmbedBuilder()
        .setColor(client.embedColor)
        .setTitle("List of Blacklisted Users")
        .setDescription(pages[page])
        .setFooter({ text: `Page ${page + 1}/${pages.length}` });

      if (pages.length === 1) {
        return message.reply({ embeds: [embedList] });
      }

      const butNext = new ButtonBuilder()
        .setCustomId("bl_next")
        .setEmoji("⏭️")
        .setStyle(ButtonStyle.Primary);

      const butPrev = new ButtonBuilder()
        .setCustomId("bl_prev")
        .setEmoji("⏮️")
        .setStyle(ButtonStyle.Primary);

      const butStop = new ButtonBuilder()
        .setCustomId("bl_stop")
        .setEmoji("⏹️")
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(butPrev, butStop, butNext);

      const msg = await message.reply({
        embeds: [embedList],
        components: [row]
      });

      const collector = msg.createMessageComponentCollector({
        filter: (b: any) => b.user.id === message.author.id,
        time: 60000 * 5,
        idle: 30000
      });

      collector.on("collect", async (button: any) => {
        await button.deferUpdate().catch(() => {});
        if (button.customId === "bl_next") {
          page = page + 1 < pages.length ? ++page : 0;
        } else if (button.customId === "bl_prev") {
          page = page > 0 ? --page : pages.length - 1;
        } else if (button.customId === "bl_stop") {
          return collector.stop();
        }

        const updatedEmbed = new EmbedBuilder()
          .setColor(client.embedColor)
          .setTitle("List of Blacklisted Users")
          .setDescription(pages[page])
          .setFooter({ text: `Page ${page + 1}/${pages.length}` });

        await msg.edit({ embeds: [updatedEmbed] }).catch(() => {});
      });

      collector.on("end", async () => {
        const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          butPrev.setDisabled(true),
          butStop.setDisabled(true),
          butNext.setDisabled(true)
        );
        await msg.edit({ components: [disabledRow] }).catch(() => {});
      });
      return;
    } else {
      const usageEmbed = new EmbedBuilder()
          .setColor("#030303")
          .setTitle("Blacklist Subcommands")
          .setDescription("Please use one of the following subcommands:")
          .addFields(
            { name: '\`blacklist add <user ID> [reason]\`', value: 'Blacklist a user by adding their ID.' },
            { name: '\`blacklist remove <user ID>\`', value: 'Remove a blacklisted user by their ID or remove all blacklisted users.' },
            { name: '\`blacklist list\`', value: 'Get a list of blacklisted users.' }
          );

      return message.update({ embeds: [usageEmbed] });
    }
  },
};
