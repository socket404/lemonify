import { EmbedBuilder, WebhookClient, ColorResolvable } from "discord.js";
import { Webhooks, embedColor } from "../../config";
import Lemonify from "../../structures/Client";

export default async (client: Lemonify, player: any) => {
  if (client.webhookLogger) {
    const server = client.guilds.cache.get(player.guildId);
    const serverName = server ? server.name : "Unknown Server";
    client.webhookLogger.sendMusicLog(
      "Player Created",
      `A music player was successfully initialized.`,
      [
        { name: "Server", value: `${serverName} (${player.guildId})`, inline: false },
        { name: "Voice Channel", value: `<#${player.voiceId}>`, inline: true },
        { name: "Text Channel", value: `<#${player.textId}>`, inline: true }
      ]
    );
  }

    client.logger.log(`Player has been created in ${player.guildId}`, "log");
    
    // Synchronize 24/7 state from database
    const twentyFourSeven = await client.twentyFourSevenManager.getConfig(player.guildId);
    if (twentyFourSeven && twentyFourSeven.isEnabled) {
        player.twentyFourSeven = true;
    }

};
