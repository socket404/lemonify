import { CommandInteraction, InteractionType, PermissionFlagsBits, PermissionsBitField, EmbedBuilder } from "discord.js";
import { logError } from "../../utils/errorLogger";
import { AggregatedSearchSuggestions } from "../../utils/SearchAggregator";
import Lemonify from "../../structures/Client";
import { prisma } from "../../db";
import { validateCommand } from "../../utils/validation/commandValidator";
import { globalRateLimiter } from "../../utils/RateLimiter";

export default {
  name: "interactionCreate",
  run: async (client: Lemonify, interaction: any) => {
    const emojibl = client.emoji.blacklist;
    // 1. Boot Safety Lock
    if (!client.readyForCommands) {
      if (interaction.isCommand()) {
        return interaction.reply({ content: "⏳ I am currently booting up and recovering sessions. Please give me a few seconds!", flags: 64 }).catch(() => {});
      }
      return;
    }

    let prefix = await client.cacheManager.getPrefix(interaction.guildId || "", client.prefix);

    if (interaction.type === InteractionType.ApplicationCommand) {
      const command = client.slashCommands.get(interaction.commandName);
      if (!command) return;



      const { handleCooldown, setCooldown, clearCooldown } = require("../../utils/cooldownManager");
      
      const isCooldownActive = handleCooldown(client, interaction, command, true);
      if (isCooldownActive) return;

      const isValid = await validateCommand(client, interaction, command, true);
      if (!isValid) return;

      setCooldown(client, interaction, command, true);

      try {
        await command.run(client, interaction, prefix);
        if (client.health) client.health.commandsExecuted++;
        if (client.webhookLogger) {
          client.webhookLogger.sendCommandLog(interaction.guild.name, interaction.guildId, interaction.user.tag, interaction.user.id, command.name, "Slash");
        }
      } catch (error) {
        clearCooldown(client, interaction, command, true);
        await logError(client, error, "Slash Command Failed", "Command Error", interaction);
        if (interaction.replied || interaction.deferred) {
          await interaction.editReply({
            content: `An unexpected error occurred.`,
          }).catch(() => {});
        } else {
          await interaction.reply({
            flags: 64,
            content: `An unexpected error occurred.`,
          }).catch(() => {});
        }
        console.error(error);
        if (client.health) client.health.commandsFailed++;
      }
    }

    if (interaction.isButton()) {
      // 0. Maintenance Mode Check
      if (client.maintenance?.enabled) {
        if (!client.owner.includes(interaction.user.id)) {
          const reason = client.maintenance.reason || "Scheduled maintenance is in progress.";
          return interaction.reply({ content: `🛠️ **Maintenance Mode Active**\n> **Reason:** ${reason}`, flags: 64 }).catch(() => {});
        }
      }

      try {
        const { customId } = interaction;


        // Favorites Ecosystem Integration
        if (customId.startsWith("favorite_track_")) {
          const identifier = customId.split("favorite_track_")[1];
          const userId = interaction.user.id;
          const player = client.manager.get(interaction.guildId);
          if (!player || !player.queue.current) return interaction.reply({ content: "No track is playing!", flags: 64 });

          const track = player.queue.current;
          
          try {
            // Check if already liked
            const exists = await prisma.favoriteSong.findUnique({
              where: { userId_identifier: { userId, identifier: identifier } }
            });

            if (exists) {
              await prisma.favoriteSong.delete({ where: { id: exists.id } });
              return interaction.reply({ content: "💔 Removed from your Favorites.", flags: 64 });
            } else {
              // Enforce 1000 Limit
              const count = await prisma.favoriteSong.count({ where: { userId } });
              if (count >= 1000) {
                return interaction.reply({ content: "🚫 You have reached the maximum limit of 1000 Favorites. Please run `?favorites remove` to free up space.", flags: 64 });
              }

              await prisma.favoriteSong.create({
                data: {
                  userId,
                  identifier: identifier,
                  title: track.title,
                  author: track.author,
                  uri: track.uri,
                  thumbnail: track.thumbnail || null,
                  length: BigInt(track.length || 0),
                  source: track.sourceName || "unknown"
                }
              });
              return interaction.reply({ content: "❤️ Added to your Favorites! Run `?favorites` to view your library.", flags: 64 });
            }
          } catch (e) {
            return interaction.reply({ content: "⏳ Database updating... Please ask the owner to run `npx prisma db push`.", flags: 64 });
          }
        }
      } catch (err) {
        console.log(err);
      }
    }


  },
};
