import { ApplicationCommandOptionType, WebhookClient } from "discord.js";
import { prisma } from "../../db";
import { Webhooks } from "../../config";
import { getBugEmbed } from "../../utils/bugHelper";
import { logError } from "../../utils/errorLogger";

async function handleBugReport(client: any, user: any, guild: any, channel: any, description: string) {
    const lastReport = await prisma.bugReport.findFirst({
        orderBy: { id: "desc" }
    });
    const nextNum = lastReport ? lastReport.id + 1 : 1;
    const bugId = `BUG-${nextNum}`;

    const report = await prisma.bugReport.create({
        data: {
            bugId,
            description,
            status: "OPEN",
            userId: user.id,
            userTag: user.tag,
            guildId: guild?.id || "DM",
            guildName: guild?.name || "Direct Message",
            channelId: channel?.id || "DM",
            channelName: channel?.name || "Direct Message",
        }
    });

    const webhookUrl = Webhooks.bug_logs;
    if (webhookUrl) {
        try {
            const webhook = new WebhookClient({ url: webhookUrl });
            const embed = await getBugEmbed(report, client);
            const response = await webhook.send({ embeds: [embed] });
            await prisma.bugReport.update({
                where: { id: report.id },
                data: { webhookMsgId: response.id }
            });
        } catch (webhookError) {
            await logError(client, webhookError, `[Bug Webhook Error] Failed to send bug webhook for ${bugId}`);
        }
    }
    return bugId;
}

export default {
  name: "bug",
    cooldown: { user: 5, guild: 0 },
  category: "System",
  aliases: ["bugreport", "reportbug"],
  description: "Report a bug or issue directly to the developers.",
  usage: "<bug description>",
  args: false,
  userPerms: [],
  owner: false,
  
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const description = args.join(" ");
    
    if (!description) {
      return message.reply({
        components: [{
            type: 17,
            components: [{ type: 10, content: `${client.emoji.redcross} | Please provide a description of the bug you encountered.\n\n**Usage:** \`${prefix}bug <description>\`` }]
        }],
        flags: 32768
      });
    }

    const m = await message.reply({
        components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.loading} | Submitting your bug report to the developers...` }] }],
        flags: 32768
    });

    try {
        const bugId = await handleBugReport(client, message.author, message.guild, message.channel, description);
        const content = `### ✅ Bug Reported Successfully\nThank you for submitting a bug report! Our developers will investigate the issue.\n\n**Bug ID:** \`${bugId}\`\n**Status:** 🔴 \`OPEN\`\n\n**Description:**\n\`\`\`${description}\`\`\`\n\n-# We will notify you via DM when the status changes.`;
        
        await m.edit({
            components: [{
                type: 17,
                components: [{ type: 10, content: content }]
            }],
            flags: 32768
        });
    } catch (error: any) {
        await logError(client, error, "[Bug Report Error] Failed to process bug command");
        await m.edit({
            components: [{
                type: 17,
                components: [{ type: 10, content: `${client.emoji.redcross} | An error occurred while submitting your bug report. Please try again later.` }]
            }],
            flags: 32768
        });
    }
  },

  options: [
    {
      name: "description",
      description: "A detailed description of the bug or issue you encountered.",
      type: ApplicationCommandOptionType.String,
      required: true
    }
  ],

  run: async (client: any, interaction: any) => {
    
    const description = interaction.options.getString("description");

    try {
        const bugId = await handleBugReport(client, interaction.user, interaction.guild, interaction.channel, description);
        const content = `### ✅ Bug Reported Successfully\nThank you for submitting a bug report! Our developers will investigate the issue.\n\n**Bug ID:** \`${bugId}\`\n**Status:** 🔴 \`OPEN\`\n\n**Description:**\n\`\`\`${description}\`\`\`\n\n-# We will notify you via DM when the status changes.`;
        
        await interaction.reply({
            components: [{
                type: 17,
                components: [{ type: 10, content: content }]
            }],
            flags: 32768 | 64
        });
    } catch (error: any) {
        await logError(client, error, "[Bug Report Error] Failed to process bug command");
        await interaction.reply({
            components: [{
                type: 17,
                components: [{ type: 10, content: `${client.emoji.redcross} | An error occurred while submitting your bug report. Please try again later.` }]
            }],
            flags: 32768 | 64
        });
    }
  }
};

