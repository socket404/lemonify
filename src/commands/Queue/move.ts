import { Message, Client, ApplicationCommandOptionType } from "discord.js";

export default {
  name: "move",
    cooldown: { user: 3, guild: 0 },
  aliases: ["mv"],
  category: "Queue",
  description: "Move a song's position in the queue.",
  args: true,
  usage: "<from> <to>",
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
                content: `${rcross} | There is no music playing.`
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

    if (!args[0] || !args[1]) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Please specify the song number to move and the target position.\nUsage: \`${prefix}move <from> <to>\``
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

    const from = Number(args[0]);
    const to = Number(args[1]);

    if (isNaN(from) || isNaN(to) || from < 1 || to < 1 || from > player.queue.size || to > player.queue.size) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Invalid position(s). Total songs in queue: **${player.queue.size}**.`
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

    if (from === to) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | The song is already at that position.`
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

    const fromIndex = from - 1;
    const toIndex = to - 1;
    const track = player.queue[fromIndex];

    // Move the track using splice
    player.queue.splice(fromIndex, 1);
    player.queue.splice(toIndex, 0, track);

    // React to user's message
    const emojiId = client.emoji.queue.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    const reply = await message.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${gtick} | Moved **[${track.title}](${track.uri})** from position **#${from}** to **#${to}**.`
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
  options: [
    {
      name: "from",
      description: "The position of the song to move.",
      required: true,
      type: ApplicationCommandOptionType.Number,
    },
    {
      name: "to",
      description: "The target position for the song.",
      required: true,
      type: ApplicationCommandOptionType.Number,
    }
  ],

  run: async (client: any, interaction: any) => {

    const player = client.manager.get(interaction.guildId);
    const rcross = client.emoji.redcross;
    const gtick = client.emoji.greentick;

    if (!player || !player.queue.current) {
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

    const from = interaction.options.getNumber("from");
    const to = interaction.options.getNumber("to");

    if (from < 1 || to < 1 || from > player.queue.size || to > player.queue.size) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Invalid position(s). Total songs in queue: **${player.queue.size}**.`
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

    if (from === to) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | The song is already at that position.`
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

    const fromIndex = from - 1;
    const toIndex = to - 1;
    const track = player.queue[fromIndex];

    // Move the track using splice
    player.queue.splice(fromIndex, 1);
    player.queue.splice(toIndex, 0, track);

    return interaction.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${gtick} | Moved **[${track.title}](${track.uri})** from position **#${from}** to **#${to}**.`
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
