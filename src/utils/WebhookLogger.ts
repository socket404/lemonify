import { EmbedBuilder, WebhookClient, ColorResolvable } from "discord.js";
import { Webhooks } from "../config";
import Lemonify from "../structures/Client";

interface LogMessage {
  url: string;
  embed: EmbedBuilder;
}

export class WebhookLogger {
  private queue: LogMessage[] = [];
  private isProcessing = false;
  private client: Lemonify;

  constructor(client: Lemonify) {
    this.client = client;
  }

  /**
   * Adds a message to the internal queue and starts processing if not already doing so.
   */
  private async push(url: string, embed: EmbedBuilder) {
    if (!url) return; // If webhook URL isn't configured, skip
    this.queue.push({ url, embed });
    if (!this.isProcessing) {
      this.processQueue();
    }
  }

  /**
   * Processes the queue with a 1-second delay between dispatches to prevent rate limiting.
   */
  private async processQueue() {
    if (this.queue.length === 0) {
      this.isProcessing = false;
      return;
    }
    
    this.isProcessing = true;
    const msg = this.queue.shift();

    if (msg) {
      try {
        const webhook = new WebhookClient({ url: msg.url });
        await webhook.send({ embeds: [msg.embed] });
      } catch (err) {
        this.client.logger.log(`[WebhookLogger] Failed to send log: ${err}`, "error");
      }
    }

    // Delay 1 second before processing next
    setTimeout(() => {
      this.processQueue();
    }, 1000);
  }

  // ==========================================
  // DISPATCH METHODS
  // ==========================================

  public sendSecurityLog(title: string, description: string, fields: any[] = []) {
    const embed = new EmbedBuilder()
      .setColor("#ED4245") // Red
      .setTitle(`🛡️ Security Alert: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Security System" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.security_logs, embed);
  }

  public sendHealthLog(title: string, description: string, status: "ok" | "warn" | "critical", fields: any[] = []) {
    let color: ColorResolvable = "#FEE75C"; // Yellow warn
    let icon = "⚠️";
    if (status === "ok") {
      color = "#57F287"; // Green
      icon = "✅";
    } else if (status === "critical") {
      color = "#ED4245"; // Red
      icon = "🚨";
    }

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${icon} System Health: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Health Monitor" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.health_logs, embed);
  }

  public sendActivityLog(title: string, description: string, status: "ok" | "warn" | "info", fields: any[] = []) {
    let color: ColorResolvable = "#5865F2"; // Info Blue
    let icon = "ℹ️";
    if (status === "ok") {
      color = "#57F287"; // Green
      icon = "🟢";
    } else if (status === "warn") {
      color = "#FEE75C"; // Yellow
      icon = "🟡";
    }

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${icon} Activity: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Activity Tracker" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.activity_logs, embed);
  }

  public sendCommandLog(guildName: string, guildId: string, userName: string, userId: string, commandName: string, usageType: string = "Unknown") {
    const embed = new EmbedBuilder()
      .setColor("#5865F2") // Blurple
      .setTitle(`⚡ Command Executed`)
      .addFields([
        { name: "Command", value: `\`/${commandName}\``, inline: true },
        { name: "Type", value: `${usageType}`, inline: true },
        { name: "User", value: `${userName} (${userId})`, inline: false },
        { name: "Server", value: `${guildName} (${guildId})`, inline: false },
      ])
      .setTimestamp()
      .setFooter({ text: "Lemonify Analytics" });
    
    this.push(Webhooks.command_logs, embed);
  }

  public sendMusicLog(title: string, description: string, fields: any[] = []) {
    const embed = new EmbedBuilder()
      .setColor("#9B59B6") // Purple
      .setTitle(`🎵 Music Activity: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Music Engine" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.music_logs, embed);
  }

  public sendConfigLog(title: string, description: string, fields: any[] = []) {
    const embed = new EmbedBuilder()
      .setColor("#E67E22") // Orange
      .setTitle(`⚙️ Config Updated: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Configs" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.config_logs, embed);
  }

  public sendGuildLog(title: string, description: string, status: "join" | "leave" | "update", fields: any[] = [], iconUrl?: string | null) {
    let color: ColorResolvable = "#57F287"; // Green
    let icon = "📥";
    if (status === "leave") {
      color = "#ED4245"; // Red
      icon = "📤";
    } else if (status === "update") {
      color = "#5865F2"; // Blurple
      icon = "🔄";
    }

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${icon} Guild: ${title}`)
      .setTimestamp()
      .setFooter({ text: "Lemonify Guild Logs" });
    
    if (description) embed.setDescription(description);
    if (fields.length > 0) embed.addFields(fields);
    if (iconUrl) embed.setThumbnail(iconUrl);

    this.push(Webhooks.guild_logs, embed);
  }

  public sendVoiceLog(title: string, description: string, status: "join" | "leave" | "move" | "recover", fields: any[] = []) {
    let color: ColorResolvable = "#57F287"; // Green (Join / Recover)
    let icon = "🎤";
    if (status === "leave") {
      color = "#ED4245"; // Red
      icon = "🔇";
    } else if (status === "move") {
      color = "#FEE75C"; // Yellow
      icon = "↪️";
    } else if (status === "recover") {
      color = "#9B59B6"; // Purple
      icon = "🔄";
    }

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${icon} Voice: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Voice Logs" });
    
    if (fields.length > 0) embed.addFields(fields);
    
    this.push(Webhooks.voice_logs, embed);
  }

  public sendModerationLog(title: string, description: string, actionColor: "green" | "red" | "orange", fields: any[] = []) {
    let color: ColorResolvable = "#E67E22"; // Default Orange
    if (actionColor === "green") color = "#57F287";
    else if (actionColor === "red") color = "#ED4245";

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`🛡️ Moderation: ${title}`)
      .setDescription(description)
      .setTimestamp()
      .setFooter({ text: "Lemonify Moderation System" });
    
    if (fields.length > 0) embed.addFields(fields);
    this.push(Webhooks.moderation_logs, embed);
  }
}
