import { ComponentType } from "discord.js";

export default {
    name: "247",
    aliases: ["247", "24/7", "24h", "24*7", "stay", "autoleave"],
    category: "Configuration",
    description: "To set the bot 247 in voice channel",
    args: false,
    usage: "",
    userPerms: ["ManageGuild"],
    botPerms: ["SendMessages" ,"ViewChannel", "EmbedLinks" ,"UseExternalEmojis" ,"Connect" ,"Speak"],
    owner: false,
    player: true,
    inVoiceChannel: true,
    sameVoiceChannel: true,
    cooldown: {
      user: 5,
      guild: 10
    },
    execute: async (message: any, args: string[], client: any, prefix: string) => {
      const gtick = client.emoji.greentick;
      const rcross = client.emoji.redcross;
      const emoji247 = client.emoji.emoji247;
      
      const player = client.manager.players.get(message.guild.id);
      if (!player) {
        return message.reply({
          components: [
            {
              type: 17,
              components: [
                {
                  type: 10,
                  content: `${rcross} | No active music player found for this guild.`
                },
                {
                  type: 14,
                  divider: true
                },
                {
                  type: 10,
                  content: `-# Lemonify • Music • Requested by @${message.author.username}`
                }
              ]
            }
          ],
          flags: 32768
        });
      }

      // Helper function to build V2 components container
      const getContainer = (state: boolean, isButtonDisabled: boolean = false, isToggledOnce: boolean = false) => {
        const channelId = message.guild.members.me.voice?.channelId || message.member?.voice.channelId || player.voiceId;
        const channelMention = channelId ? ` <#${channelId}>` : "";
        const titleLine = `${emoji247} 24/7 Voice Channel Mode\n\n`;
        
        let statusLine = state 
          ? `**Status**: Enabled ${gtick}\n**Channel**:${channelMention}\n-# The bot will remain in the voice channel permanently.`
          : `**Status**: Disabled ${rcross}\n-# The bot will disconnect when the channel is empty.`;

        if (isToggledOnce) {
          statusLine = state
            ? `**Status**: Enabled ${gtick}\n**Channel**:${channelMention}\n-# Settings updated. Run again to change.`
            : `**Status**: Disabled ${rcross}\n-# Settings updated. Run again to change.`;
        } else if (isButtonDisabled) {
          statusLine = state
            ? `**Status**: Enabled ${gtick}\n**Channel**:${channelMention}\n-# Session expired. Run again to change.`
            : `**Status**: Disabled ${rcross}\n-# Session expired. Run again to change.`;
        }

        // Dynamic button label and style based on active/disabled state
        let btnLabel = state ? "Disable 24/7" : "Enable 24/7";
        let btnStyle = state ? 4 : 3; // 4 = Danger (Red), 3 = Success (Green)

        if (isButtonDisabled) {
          btnLabel = state ? "Enabled" : "Disabled";
          btnStyle = state ? 3 : 4; // Green if enabled, Red if disabled
        }

        return {
          type: 17, // ComponentType.Container
          components: [
            {
              type: 9, // ComponentType.Section
              components: [
                {
                  type: 10, // ComponentType.TextDisplay
                  content: `${titleLine}${statusLine}`
                }
              ],
              accessory: {
                type: 11, // ComponentType.Thumbnail
                media: { url: message.author.displayAvatarURL({ extension: "png" }) },
                description: "User profile avatar"
              }
            },
            {
              type: 14, // ComponentType.Separator
              divider: true
            },
            {
              type: 1, // ComponentType.ActionRow
              components: [
                {
                  type: 2, // ComponentType.Button
                  customId: "toggle_247",
                  label: btnLabel,
                  style: btnStyle,
                  disabled: isButtonDisabled
                }
              ]
            },
            {
              type: 14,
              divider: true
            },
            {
              type: 10,
              content: `-# Lemonify • Music • Requested by @${message.author.username}`
            }
          ]
        };
      };

      // Send initial state message using Message Components V2
      const initialConfig = getContainer(player.twentyFourSeven);
      const replyMessage = await message.reply({
        components: [initialConfig as any],
        flags: 32768 // MessageFlags.IsComponentsV2 (1 << 15)
      });

      // Create click collector
      const collector = replyMessage.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 60000 // 60 seconds active interaction window
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== message.author.id) {
          return interaction.reply({
            content: "❌ You cannot modify the 24/7 configuration for this session.",
            flags: 64
          });
        }

        

        const newState = !player.twentyFourSeven;
        player.twentyFourSeven = newState;
        const { queueUpdate } = require("../../utils/playerUpdateManager");
        queueUpdate(client, player).catch(() => {});

        const res = await client.twentyFourSevenManager.toggle(
          message.guild.id,
          newState,
          message.guild.members.me.voice?.channelId || null,
          message.channelId
        );

        if (!res.success) {
          // Revert if DB fails
          player.twentyFourSeven = !newState;
          await interaction.followUp({
            content: `❌ Failed to update 24/7 settings: ${res.message}`,
            flags: 64
          }).catch(() => {});
          return;
        }

        // React with 24/7 emoji
        message.react(`${emoji247}`).catch(() => {});

        if (client.webhookLogger) {
          client.webhookLogger.sendMusicLog("24/7 Mode Toggled", `24/7 mode was ${newState ? "enabled" : "disabled"}.`, [
            { name: "Server", value: `${message.guild.name} (${message.guild.id})`, inline: true },
            { name: "User", value: `${interaction.user.tag} (${interaction.user.id})`, inline: true }
          ]);
        }

        // Since it is a one-time use, edit message to the new state and disable the button/card
        const updatedConfig = getContainer(newState, true, true);
        await replyMessage.edit({
          components: [updatedConfig as any]
        }).catch(() => {});

        collector.stop("clicked");
      });

      collector.on("end", async (collected, reason) => {
        if (reason !== "clicked") {
          // Disable toggle button on timeout
          const disabledConfig = getContainer(player.twentyFourSeven, true);
          await replyMessage.edit({
            components: [disabledConfig as any]
          }).catch(() => {});
        }
        // Auto-delete the config message 5 seconds after collector ends
        setTimeout(() => replyMessage.delete().catch(() => {}), 5000);
      });
    },

  run: async (client: any, interaction: any) => {
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;
    const emoji247 = client.emoji.emoji247;
    
    const player: any = client.manager.players.get(interaction.guildId);
    if (!player) {
      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | No active music player found for this guild.`
              },
              {
                type: 14,
                divider: true
              },
              {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
              }
            ]
          }
        ]
      });
    }

    // Helper function to build V2 components container
    const getContainer = (state: boolean, isButtonDisabled: boolean = false, isToggledOnce: boolean = false) => {
      const channelId = interaction.guild.members.me.voice?.channelId || interaction.member?.voice.channelId || player.voiceId;
      const channelMention = channelId ? ` <#${channelId}>` : "";
      const titleLine = `${emoji247} 24/7 Voice Channel Mode\n\n`;
      
      let statusLine = state 
        ? `**Status**: Enabled ${gtick || "🟢"}\n**Channel**:${channelMention}\n-# The bot will remain in the voice channel permanently.`
        : `**Status**: Disabled ${rcross || "🔴"}\n-# The bot will disconnect when the channel is empty.`;

      if (isToggledOnce) {
        statusLine = state
          ? `**Status**: Enabled ${gtick || "🟢"}\n**Channel**:${channelMention}\n-# Settings updated. Run again to change.`
          : `**Status**: Disabled ${rcross || "🔴"}\n-# Settings updated. Run again to change.`;
      } else if (isButtonDisabled) {
        statusLine = state
          ? `**Status**: Enabled ${gtick || "🟢"}\n**Channel**:${channelMention}\n-# Session expired. Run again to change.`
          : `**Status**: Disabled ${rcross || "🔴"}\n-# Session expired. Run again to change.`;
      }

      // Dynamic button label and style based on active/disabled state
      let btnLabel = state ? "Disable 24/7" : "Enable 24/7";
      let btnStyle = state ? 4 : 3; // 4 = Danger (Red), 3 = Success (Green)

      if (isButtonDisabled) {
        btnLabel = state ? "Enabled" : "Disabled";
        btnStyle = state ? 3 : 4; // Green if enabled, Red if disabled
      }

      return {
        type: 17, // ComponentType.Container
        components: [
          {
            type: 9, // ComponentType.Section
            components: [
              {
                type: 10, // ComponentType.TextDisplay
                content: `${titleLine}${statusLine}`
              }
            ],
            accessory: {
              type: 11, // ComponentType.Thumbnail
              media: { url: interaction.user.displayAvatarURL({ extension: "png" }) },
              description: "User profile avatar"
            }
          },
          {
            type: 14, // ComponentType.Separator
            divider: true
          },
          {
            type: 1, // ComponentType.ActionRow
            components: [
              {
                type: 2, // ComponentType.Button
                customId: "toggle_247",
                label: btnLabel,
                style: btnStyle,
                disabled: isButtonDisabled
              }
            ]
          },
          {
            type: 14,
            divider: true
          },
          {
            type: 10,
            content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
          }
        ]
      };
    };

    // Send initial state message using Message Components V2
    const initialConfig = getContainer(player.twentyFourSeven);
    await interaction.reply({
      components: [initialConfig as any],
      flags: 32768
    });

    const replyMessage = await interaction.fetchReply();

    // Create click collector
    const collector = replyMessage.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000 // 60 seconds active interaction window
    });

    collector.on("collect", async (btnInteraction: any) => {
      if (btnInteraction.user.id !== interaction.user.id) {
        return btnInteraction.reply({
          content: "❌ You cannot modify the 24/7 configuration for this session.",
          flags: 64 // MessageFlags.Ephemeral
        });
      }

      

      const newState = !player.twentyFourSeven;
      player.twentyFourSeven = newState;
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});

      const res = await client.twentyFourSevenManager.toggle(
        interaction.guildId,
        newState,
        interaction.guild.members.me.voice?.channelId || null,
        interaction.channelId
      );

      if (!res.success) {
        // Revert if DB fails
        player.twentyFourSeven = !newState;
        await btnInteraction.followUp({
          content: `❌ Failed to update 24/7 settings: ${res.message}`,
          flags: 64 // MessageFlags.Ephemeral
        }).catch(() => {});
        return;
      }

      if (client.webhookLogger) {
        client.webhookLogger.sendMusicLog("24/7 Mode Toggled", `24/7 mode was ${newState ? "enabled" : "disabled"}.`, [
          { name: "Server", value: `${interaction.guild.name} (${interaction.guild.id})`, inline: true },
          { name: "User", value: `${interaction.user.tag} (${interaction.user.id})`, inline: true }
        ]);
      }

      // Since it is a one-time use, edit message to the new state and disable the button/card
      const updatedConfig = getContainer(newState, true, true);
      await btnInteraction.update({
        components: [updatedConfig as any]
      }).catch(() => {});

      collector.stop("clicked");
    });

    collector.on("end", async (collected: any, reason: string) => {
      if (reason !== "clicked") {
        // Disable toggle button on timeout
        const disabledConfig = getContainer(player.twentyFourSeven, true);
        await interaction.editReply({
          components: [disabledConfig as any]
        }).catch(() => {});
      }
    });
  }
};