
export default {
  name: "stop",
    cooldown: { user: 3, guild: 0 },
  category: "Playback",
  description: "Stops the music.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;

    if (!player.queue.current) {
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

    player.set("autoplay", false);
    player.queue.clear();
    await player.stop();

    // React to user's message
    const emojiId = client.emoji.stop.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    const reply = await message.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${gtick} | **Stopped the music.**`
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
  },

  run: async (client: any, interaction: any) => {
    

    const player = interaction.client.manager.get(interaction.guildId);
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;

    if (!player.queue.current) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | There is no music playing.`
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

    player.set("autoplay", false);
    player.queue.clear();
    await player.stop();

    return interaction.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${gtick} | **Stopped the music.**`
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

