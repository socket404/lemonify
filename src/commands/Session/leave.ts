import { safeDestroy } from "../../utils/functions";
import { DisconnectReason } from "../../structures/DisconnectReason";

export default {
  name: "leave",
    cooldown: { user: 3, guild: 0 },
  aliases: ["dc", "disconnect"],
  category: "Session",
  description: "Disconnects the bot from your voice channel.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = message.client.manager.get(message.guild.id);
    const emojileave = client.emoji.leave;
    const rcross = client.emoji.redcross;

    if (!player) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | I am not in a voice channel.`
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

    try {
      await safeDestroy(client, player);

      // React to user's message
      const emojiId = emojileave.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      const reply = await message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${emojileave} | **Left the voice channel.**\nThank you for using ${client.user.username}!`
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
      setTimeout(() => reply.delete().catch(() => {}), 5000);
      return reply;
    } catch (error) {
      console.error("Error while leaving voice channel:", error);
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | An error occurred while leaving the voice channel.`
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
  },

  run: async (client: any, interaction: any) => {
    const player = client.manager.players.get(interaction.guildId);
    const emojileave = client.emoji.leave;
    const rcross = client.emoji.redcross;

    if (!player) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | I am not in a voice channel.`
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
        ],
        flags: 32768
      });
    }

    client.disconnectReasons.set(player.guildId, DisconnectReason.MANUAL);
    
    await interaction.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${emojileave} | **Left the voice channel.**\nThank you for using ${interaction.client.user.username}!`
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
      ],
      flags: 32768
    });

    await safeDestroy(client, player);
    return;
  }
};

