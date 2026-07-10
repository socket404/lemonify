import { EmbedBuilder, WebhookClient } from "discord.js";
import { Webhooks } from "../config";

export const logError = async (client: any, error: any, context: string, category: string = "System Error", cmdContext?: any) => {
  // 1. Terminal Logging: Print a clean, formatted warning/error message without raw stack traces
  const errorMessage = error.message || String(error);
  const errorCode = error.code ? ` [Code: ${error.code}]` : "";
  client.logger.log(`[${category}] ${context} - Error: ${errorMessage}${errorCode}\n${error.stack}`, "error");

  let guildInfo = "N/A";
  let userInfo = "N/A";
  let commandInfo = "N/A";

  if (cmdContext) {
    if (cmdContext.guild) guildInfo = `${cmdContext.guild.name} (${cmdContext.guildId})`;
    if (cmdContext.user || cmdContext.author) {
      const u = cmdContext.user || cmdContext.author;
      userInfo = `${u.tag} (${u.id})`;
    }
    if (cmdContext.commandName) commandInfo = `/${cmdContext.commandName}`;
    else if (cmdContext.content) commandInfo = `Prefix: ${cmdContext.content.split(" ")[0]}`;
  }

  const memUsage = process.memoryUsage();
  const memoryStr = `${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`;

  let color = "#ED4245"; // Default Red
  let icon = "⚠️";
  if (category === "Command Error") { color = "#E67E22"; icon = "⌨️"; }
  else if (category === "Database Error") { color = "#3498DB"; icon = "🗄️"; }
  else if (category === "Lavalink Error") { color = "#9B59B6"; icon = "🎵"; }
  else if (category === "API Error") { color = "#F1C40F"; icon = "🌐"; }
  else if (category === "Canvas Error") { color = "#E91E63"; icon = "🖼️"; }
  else if (category === "System Error") { color = "#ED4245"; icon = "🚨"; }

  // 2. Build Rich Embed
  const embed = new EmbedBuilder()
    .setColor(color as any)
    .setTitle(`${icon} Error Caught: ${context}`)
    .setDescription(`\`\`\`js\n${error.stack || error.message || String(error)}\n\`\`\``)
    .addFields([
      { name: "Category", value: `**${category}**`, inline: true },
      { name: "Guild", value: guildInfo, inline: true },
      { name: "User", value: userInfo, inline: true },
      { name: "Command", value: commandInfo, inline: true },
      { name: "Memory Usage", value: memoryStr, inline: true },
      { name: "Bot Version", value: "v1.0.0", inline: true },
      { name: "Error Message", value: errorMessage || "N/A", inline: false }
    ])
    .setTimestamp();

  // 3. Webhook Delivery
  const webhookUrl = (Webhooks as any).error_logs;
  if (webhookUrl) {
    try {
      const webhook = new WebhookClient({ url: webhookUrl });
      await webhook.send({ embeds: [embed] });
      return;
    } catch (webhookErr) {
      client.logger.log(`Failed to send error log via webhook: ${webhookErr}`, "error");
    }
  }
};
