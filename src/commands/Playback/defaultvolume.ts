import { Message, Client } from "discord.js";

export default {
  name: "defaultvolume",
    cooldown: { user: 3, guild: 0 },
  aliases: ["defvol"],
  category: "Playback",
  description: "Reset the player volume to the default level (80%).",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: Message, args: string[], client: any, prefix: string) => {
    const player = client.manager.get(message.guild.id);
    const rcross = client.emoji.redcross;
    const gtick = client.emoji.greentick;

    if (!player || !player.queue.current) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | There Is No Music Playing`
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

    player.setVolume(80);
    
    const volEmoji = client.emoji.highvolume;

    // React to user's message
    const emojiId = volEmoji.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    const reply = await message.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${volEmoji} | **Volume set to default level (80%).**`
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
  }
,

  run: async (client: any, interaction: any) => {

    const player = client.manager.get(interaction.guildId);
    const rcross = client.emoji.redcross;
    const volEmoji = client.emoji.highvolume;

    if (!player || !player.queue.current) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Please play a song before running this command.`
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

    const volume = 80;
    player.setVolume(volume);

    return interaction.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${volEmoji} | Server Default Volume Set To \`${volume}\``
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
};
