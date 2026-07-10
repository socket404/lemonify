import { ApplicationCommandOptionType, EmbedBuilder } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "maintenance",
  aliases: ["maint"],
  category: "Developer",
  description: "Toggles or checks maintenance mode for the bot.",
  args: false,
  usage: "<on/off/status> [reason]",
  userPerms: [],
  owner: true,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,

  execute: async (message: any, args: string[], client: any, prefix: string) => {
    if (!args.length || args[0].toLowerCase() === "status") {
      return handleStatus(client, message, false, prefix);
    }

    const action = args[0].toLowerCase();
    const reason = args.slice(1).join(" ") || "Routine maintenance.";
    const userTag = message.author.tag;

    if (action === "on" || action === "enable") {
      client.maintenance = { enabled: true, reason, enabledBy: userTag, enabledAt: Date.now() };
      logMaintenance(client, "Enabled", reason, userTag);
      return sendSuccess(message, `**Maintenance Mode Enabled**\n> Reason: ${reason}\nAll non-owner users are now blocked from using commands.`, "greentick");
    } else if (action === "off" || action === "disable") {
      client.maintenance = { enabled: false, reason: "" };
      logMaintenance(client, "Disabled", "N/A", userTag);
      return sendSuccess(message, `**Maintenance Mode Disabled**\nNormal operations have been restored.`, "greentick");
    } else {
      return sendError(message, `Invalid argument. Use \`${prefix}maintenance on\` or \`${prefix}maintenance off\``);
    }
  },
  
  options: [
    {
      name: "action",
      description: "Turn maintenance mode on/off, or check status.",
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: "Status", value: "status" },
        { name: "Enable", value: "on" },
        { name: "Disable", value: "off" }
      ]
    },
    {
      name: "reason",
      description: "Reason for maintenance (if enabling).",
      type: ApplicationCommandOptionType.String,
      required: false
    }
  ],

  run: async (client: any, interaction: any) => {
    
    
    const action = interaction.options.getString("action");
    const reason = interaction.options.getString("reason") || "Routine maintenance.";
    const userTag = interaction.user.tag;

    if (action === "status") {
      return handleStatus(client, interaction, true, "/");
    }

    if (action === "on") {
      client.maintenance = { enabled: true, reason, enabledBy: userTag, enabledAt: Date.now() };
      logMaintenance(client, "Enabled", reason, userTag);
      return sendSuccess(interaction, `**Maintenance Mode Enabled**\n> Reason: ${reason}\nAll non-owner users are now blocked from using commands.`, "greentick");
    } else {
      client.maintenance = { enabled: false, reason: "" };
      logMaintenance(client, "Disabled", "N/A", userTag);
      return sendSuccess(interaction, `**Maintenance Mode Disabled**\nNormal operations have been restored.`, "greentick");
    }
  }
};

async function handleStatus(client: any, ctx: any, isInteraction: boolean, prefix: string) {
  const isEnabled = client.maintenance?.enabled;
  const status = isEnabled ? "🟢 Enabled" : "🔴 Disabled";
  const reason = client.maintenance?.reason || "None provided";
  const enabledBy = client.maintenance?.enabledBy || "Unknown";
  const enabledAt = client.maintenance?.enabledAt ? `<t:${Math.floor(client.maintenance.enabledAt / 1000)}:R>` : "N/A";

  const embed = new EmbedBuilder()
    .setColor(client.embedColor)
    .setTitle("🛠️ Maintenance Mode Status")
    .setDescription(`**Current Status:** ${status}`);

  if (isEnabled) {
    embed.addFields(
      { name: "Reason", value: `> ${reason}`, inline: false },
      { name: "Enabled By", value: `> ${enabledBy}`, inline: true },
      { name: "Enabled At", value: `> ${enabledAt}`, inline: true }
    );
  }

  embed.setFooter({ text: `Usage: ${prefix}maintenance <on|off> [reason]` });

  if (isInteraction) {
    return ctx.reply({ embeds: [embed] }).catch(() => {});
  } else {
    return ctx.reply({ embeds: [embed] }).catch(() => {});
  }
}

function logMaintenance(client: any, action: string, reason: string, userTag: string) {
  if (client.webhookLogger) {
    client.webhookLogger.sendModerationLog(`Maintenance Mode ${action}`, `Maintenance mode has been modified.`, action === "Enabled" ? "orange" : "green", [
      { name: "Action", value: action, inline: true },
      { name: "Modified By", value: userTag, inline: true },
      { name: "Reason", value: reason, inline: false }
    ]);
  }
}
