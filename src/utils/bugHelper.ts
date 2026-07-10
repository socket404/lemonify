import { WebhookClient, EmbedBuilder } from "discord.js";
import { Webhooks } from "../config";
import { logError } from "./errorLogger";
import { prisma } from "../db";

export const getBugEmbed = async (report: any, client: any) => {
  let statusText = "🔴 **OPEN**";
  let statusColor = client.embedColor || "#030303";

  switch (report.status) {
    case "OPEN":
      statusText = "🔴 **OPEN**";
      statusColor = "#ED4245";
      break;
    case "IN_PROGRESS":
      statusText = "🟡 **IN PROGRESS**";
      statusColor = "#E6A23C";
      break;
    case "FIXED":
      statusText = "🟢 **FIXED**";
      statusColor = "#57F287";
      break;
    case "CLOSED":
      statusText = "⚪ **CLOSED**";
      statusColor = "#95A5A6";
      break;
    case "REJECTED":
      statusText = "⚫ **REJECTED**";
      statusColor = "#2C2F33";
      break;
  }

  // Count the total reports submitted by the reporter
  const totalUserReports = await prisma.bugReport.count({
    where: { userId: report.userId }
  });

  const embed = new EmbedBuilder()
    .setColor(statusColor)
    .setTitle(`🪲 Bug Report: ${report.bugId}`)
    .setDescription(report.description)
    .addFields([
      { name: "Reported By", value: `${report.userTag} (\`${report.userId}\`)`, inline: true },
      { name: "Total Reports", value: `\`${totalUserReports}\` submitted`, inline: true },
      { name: "Status", value: statusText, inline: true },
      { name: "Guild", value: `${report.guildName} (\`${report.guildId}\`)`, inline: true },
      { name: "Channel", value: `#${report.channelName} (\`${report.channelId}\`)`, inline: true },
      { name: "User Profile", value: `[Click Here](https://discord.com/users/${report.userId})`, inline: true }
    ])
    .setTimestamp(new Date(report.createdAt));

  if (report.rejectionReason) {
    embed.addFields({ name: "Rejection Reason", value: `\`${report.rejectionReason}\`` });
  }

  if (report.status !== "OPEN") {
    embed.setFooter({ text: `Last Updated` }).setTimestamp(new Date(report.updatedAt));
  }

  return embed;
};

export const updateBugWebhook = async (report: any, client: any) => {
  const webhookUrl = Webhooks.bug_logs;
  if (!webhookUrl || !report.webhookMsgId) return;

  try {
    const webhook = new WebhookClient({ url: webhookUrl });
    const embed = await getBugEmbed(report, client);
    await webhook.editMessage(report.webhookMsgId, {
      embeds: [embed]
    });
  } catch (error) {
    await logError(client, error, `Bug Webhook Update Failed [${report.bugId}]`, "API Error");
  }
};
