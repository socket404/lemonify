import {  ApplicationCommandOptionType } from "discord.js";
import { prisma } from "../../db";

export default {
    name: "setprefix",
    category: "Configuration",
    description: "To view or change the bot prefix",
    args: false,
    usage: "[new prefix]",
    aliases: ["prefix", "changeprefix"],
    userPerms: ['ManageGuild'],
    botPerms: ["SendMessages", "ViewChannel", "EmbedLinks", "UseExternalEmojis"],
    player: false,
    owner: false,
    cooldown: {
      user: 5,
      guild: 10
    },
    execute: async (message: any, args: any[], client: any, prefix: string) => {
        const gtick = client.emoji.greentick;
        const rcross = client.emoji.redcross;
        const prefixEmoji = client.emoji.pre;
        
        let data = await prisma.prefix.findUnique({ where: { guildId: message.guildId || "" } });
        const currentPrefix = data && data.prefix ? data.prefix : client.prefix;
        const inputPrefix = args.join(" ").trim();

        const getContainer = (title: string, description: string) => {
          return {
            type: 17, // ComponentType.Container
            components: [
              {
                type: 10, // ComponentType.TextDisplay
                content: `${prefixEmoji || "🔧"} # ${title}\n\n${description}`
              },
              {
                type: 14, // ComponentType.Separator
                divider: true
              },
              {
                type: 10, // ComponentType.TextDisplay
                content: `-# Lemonify • Server Settings • Requested by @${message.author.username}`
              }
            ]
          };
        };  

        // If no prefix is provided in arguments, display current prefix info card
        if (!inputPrefix) {
          const infoContainer = getContainer(
            "Server Prefix Configuration",
            `### Current Setting\n` +
            `• Server Prefix: \`${currentPrefix}\`\n\n` +
            `### Usage Examples\n` +
            `• Update prefix: \`${currentPrefix}setprefix <new_prefix>\`\n\n` +
            `### Configuration Rules\n` +
            `• Maximum length of **3** characters.\n` +
            `• Requires **Manage Server** permissions.\n` +
            `• Valid examples: \`!\`, \`?\`, \`g.\`, \`t!\``
          );
          return message.reply({
            components: [infoContainer as any],
            flags: 32768 // MessageFlags.IsComponentsV2
          });
        }

        // Direct command argument configuration (Backward compatibility)
        if (inputPrefix.length > 3) {
            const errorContainer = getContainer(
                "Prefix Update Failed",
                `### Configuration Error\n` +
                `${rcross} You cannot set a prefix with more than **3** characters!\n\n` +
                `### Valid Examples\n` +
                `• Standard symbols: \`!\`, \`?\`, \`$\`\n` +
                `• Custom tags: \`g.\`, \`t!\`, \`l\``
            );
            return message.reply({
                components: [errorContainer as any],
                flags: 32768
            });
        }

        if (data) {
            await prisma.prefix.update({
                where: { guildId: message.guildId || "" },
                data: {
                    oldPrefix: prefix,
                    prefix: inputPrefix
                }
            });
        } else {
            await prisma.prefix.create({
                data: {
                    guildId: message.guildId || "",
                    prefix: inputPrefix,
                    oldPrefix: prefix
                }
            });
        }

        if (client.webhookLogger) {
          client.webhookLogger.sendConfigLog("Prefix Changed", `A server changed its custom command prefix.`, [
            { name: "Server", value: `${message.guild.name} (${message.guild.id})`, inline: true },
            { name: "Old Prefix", value: `\`${currentPrefix}\``, inline: true },
            { name: "New Prefix", value: `\`${inputPrefix}\``, inline: true }
          ]);
        }

        const successContainer = getContainer(
          "Prefix Updated Successfully",
          `### Changes Applied\n` +
          `• Previous Prefix: \`${currentPrefix}\`\n` +
          `• New Prefix: \`${inputPrefix}\`\n\n` +
          `### Command Preview\n` +
          `• Help command: \`${inputPrefix}help\`\n` +
          `• Play command: \`${inputPrefix}play\`\n` +
          `• Queue command: \`${inputPrefix}queue\`\n\n` +
          `${gtick} Prefix updated successfully. Use the new prefix for all future commands.`
        );
        return message.reply({
          components: [successContainer as any],
          flags: 32768
        });
    }
,
  options: [
    {
      name: "prefix",
      description: "New bot prefix.",
      required: true,
      type: ApplicationCommandOptionType.String,
    },
  ],

  run: async (client: any, interaction: any, prefix: string) => {
    const pre = interaction.options.getString("prefix")?.trim();
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;
    const prefixEmoji = client.emoji.pre;

    const getContainer = (title: string, description: string) => {
      return {
        type: 17, // ComponentType.Container
        components: [
          {
            type: 10, // ComponentType.TextDisplay
            content: `${prefixEmoji || "🔧"} ## ${title}\n\n${description}`
          },
          {
            type: 14, // ComponentType.Separator
            divider: true
          },
          {
            type: 10, // ComponentType.TextDisplay
            content: `-# Lemonify • Server Settings • Requested by @${interaction.user.username}`
          }
        ]
      };
    };

    if (!pre || pre.length === 0) {
      const errorContainer = getContainer(
        "Prefix Update Failed",
        `### Configuration Error\n${rcross} Please provide the new prefix to set!`
      );
      return interaction.reply({
        components: [errorContainer as any],
        flags: 64 | 32768 // MessageFlags.Ephemeral | MessageFlags.IsComponentsV2
      }).catch((err: any) => console.error("Promise Rejected At", err));
    }

    if (pre.length > 3) {
      const errorContainer = getContainer(
        "Prefix Update Failed",
        `### Configuration Error\n` +
        `${rcross} You cannot set a prefix with more than **3** characters!\n\n` +
        `### Valid Examples\n` +
        `• Standard symbols: \`!\`, \`?\`, \`$\`\n` +
        `• Custom tags: \`g.\`, \`t!\`, \`l\``
      );
      return interaction.reply({
        components: [errorContainer as any],
        flags: 64 | 32768 // MessageFlags.Ephemeral | MessageFlags.IsComponentsV2
      }).catch((err: any) => console.error("Promise Rejected At", err));
    }

    let data = await prisma.prefix.findUnique({
      where: { guildId: interaction.guildId }
    });

    const currentPrefix = data && data.prefix ? data.prefix : client.prefix;

    if (data) {
      await prisma.prefix.update({
        where: { guildId: interaction.guildId },
        data: {
          oldPrefix: currentPrefix,
          prefix: pre
        }
      });
    } else {
      await prisma.prefix.create({
        data: {
          guildId: interaction.guildId,
          prefix: pre,
          oldPrefix: currentPrefix
        }
      });
    }

    if (client.webhookLogger) {
      client.webhookLogger.sendConfigLog("Prefix Changed", `A server changed its custom command prefix.`, [
        { name: "Server", value: `${interaction.guild.name} (${interaction.guild.id})`, inline: true },
        { name: "Old Prefix", value: `\`${currentPrefix}\``, inline: true },
        { name: "New Prefix", value: `\`${pre}\``, inline: true }
      ]);
    }

    const successContainer = getContainer(
      "Prefix Updated Successfully",
      `### Changes Applied\n` +
      `• Previous Prefix: \`${currentPrefix}\`\n` +
      `• New Prefix: \`${pre}\`\n\n` +
      `### Command Preview\n` +
      `• Help command: \`${pre}help\`\n` +
      `• Play command: \`${pre}play\`\n` +
      `• Queue command: \`${pre}queue\`\n\n` +
      `${gtick} Prefix updated successfully. Use the new prefix for all future commands.`
    );

    return interaction.reply({
      components: [successContainer as any],
      flags: 32768 // MessageFlags.IsComponentsV2
    }).catch((err: any) => console.error("Promise Rejected At", err));
  }
};
