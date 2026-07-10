import { EmbedBuilder, Message, Client, PermissionsBitField, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { handleCooldown, setCooldown, clearCooldown } from "../../utils/cooldownManager";
import { logError } from "../../utils/errorLogger";
import { prisma } from "../../db";
import moment from "moment";
import Lemonify from "../../structures/Client";
import { validateCommand } from "../../utils/validation/commandValidator";
import { globalRateLimiter } from "../../utils/RateLimiter";

export default {
    name: "messageCreate",
    run: async (client: Lemonify, message: any) => {
      if (message.author.bot) return;
      const server = message.guild;
      if (!server) return;

      const emojibl = client.emoji.blacklist;
      const emojidot = client.emoji.whitedot;



      // 1. Boot Safety Lock
      if (!client.readyForCommands) {
        if (message.content.match(new RegExp(`^<@!?${client.user.id}>`))) {
          return message.reply({ content: "⏳ I am currently booting up and recovering sessions. Please give me a few seconds!" }).catch(() => {});
        }
        return;
      }



      const prefix = await client.cacheManager.getPrefix(message.guildId || "", client.prefix);

      const mentionRegex = RegExp(`^<@!?${client.user.id}>$`); 
      if (message.content.match(mentionRegex)) {
            var support = client.config.links.support;
            var invite = client.config.links.invite;
            var website = client.config.links.website;

            const v2Container = {
              type: 17,
              components: [
                {
                  type: 9,
                  components: [
                    {
                      type: 10,
                      content: `### 👋 Hey there!\nI am <@${client.user.id}>, a high-quality music bot packed with rich features.\n\n**__Guild Settings:__**\n${emojidot} **Prefix:** \`${prefix}\`\n${emojidot} **Server ID:** \`${server.id}\`\n\n${client.emoji.info} Type \`${prefix}help\` to see all commands, or \`${prefix}play <song>\` to start listening!`
                    }
                  ],
                  accessory: {
                    type: 11,
                    media: { url: client.user.displayAvatarURL({ extension: "png" }) }
                  }
                },
                { type: 14, divider: true },
                {
                  type: 1,
                  components: [
                    { type: 2, style: 5, label: "Invite", url: invite, emoji: { id: client.emoji.invite.match(/:(\d+)>/)?.[1] } },
                    { type: 2, style: 5, label: "Support", url: support, emoji: { id: client.emoji.support.match(/:(\d+)>/)?.[1] } },
                    { type: 2, style: 5, label: "Website", url: website, emoji: { id: client.emoji.website.match(/:(\d+)>/)?.[1] } }
                  ]
                }
              ]
            };

            message.reply({ components: [v2Container as any], flags: 32768 });
      }

      // 3. Prefix Detection & NoPrefix Optimization
      const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const standardPrefixRegex = new RegExp(`^(<@!?${client.user.id}>|${escapeRegex(prefix)})\\s*`);
      
      let match = message.content.match(standardPrefixRegex);
      let matchedPrefix = "";

      if (match) {
        matchedPrefix = match[0];
      } else {
        // Not a standard prefix. Check memory cache for noprefix
        const noprefix = await client.cacheManager.getNoPrefix(message.author.id, client.db);
        if (noprefix) {
          matchedPrefix = ""; // Empty prefix
        } else {
          return; // Definitely not a command
        }
      }

      const args = message.content.slice(matchedPrefix.length).trim().split(/ +/);
      const commandName = args.shift()?.toLowerCase() || "";

      const command = client.commands.get(commandName) ||
          client.commands.find((cmd) => cmd.aliases && cmd.aliases.includes(commandName));

      if (!command) return;



      const isCooldownActive = handleCooldown(client, message, command, false);
      if (isCooldownActive) return;



      if (!message.guild.members.me?.permissions.has(PermissionsBitField.resolve('SendMessages'))) {
          await message.author.send({ content: `I don't have **\`SEND_MESSAGES\`** permission in <#${message.channelId}> to execute this **\`${command.name}\`** command.` }).catch(() => { });
          return;
      }

      if (!message.guild.members.me?.permissions.has(PermissionsBitField.resolve('ViewChannel'))) return;

      if (!message.guild.members.me?.permissions.has(PermissionsBitField.resolve('EmbedLinks'))) {
          await message.reply({ content: `I don't have **\`EMBED_LINKS\`** permission in <#${message.channelId}> to execute this **\`${command.name}\`** command.` }).catch(() => { });
          return;
      }

      if (command.args && !args.length) {
          let usageText = command.usage ? command.usage : "";
          if (usageText && !usageText.toLowerCase().includes("please provide") && !usageText.includes(prefix)) {
             usageText = `\`${prefix}${command.name} ${usageText}\``;
          }

          return message.reply({
            components: [
              {
                type: 17,
                components: [
                  { type: 10, content: `${client.emoji.redcross} | **Missing Arguments!** You didn't provide enough information.` },
                  { type: 14, divider: true },
                  { type: 10, content: `> **Usage:** ${usageText}` },
                  { type: 14, divider: true },
                  { type: 10, content: `-# ${client.emoji.info} Type \`${prefix}help ${command.name}\` for more details.` }
                ]
              }
            ],
            flags: 32768
          });
      }

      const isValid = await validateCommand(client, message, command, false);
      if (!isValid) return;

      setCooldown(client, message, command, false);

      try {
          await command.execute(message, args, client, prefix);
          await prisma.user.upsert({
              where: { id: message.author.id },
              update: { commandsUsed: { increment: 1 } },
              create: { id: message.author.id, commandsUsed: 1 }
          }).catch(() => {});
          
          if (client.webhookLogger) {
            const usageType = matchedPrefix === "" ? "No-Prefix" : "Prefix";
            client.webhookLogger.sendCommandLog(message.guild.name, message.guildId, message.author.tag, message.author.id, command.name, usageType);
          }
      } catch (error) {
          clearCooldown(client, message, command, false);
          await logError(client, error, "Prefix Command Failed", "Command Error", message);
          
          if (client.health) client.health.commandsFailed++;
          const errorEmbed = new EmbedBuilder().setColor(client.embedColor).setDescription("There was an error executing that command.\nI have contacted the owner of the bot to fix it immediately.");
          return message.channel.send({ embeds: [errorEmbed] }).catch(() => {});
      }
    }
};
