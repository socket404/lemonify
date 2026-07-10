import { ApplicationCommandOptionType } from "discord.js";
import { buildPagination } from "../../utils/ComponentHandler";
import load from "lodash";
import { convertTime } from "../../utils/convert";

export default {
  name: "queue",
    cooldown: { user: 3, guild: 0 },
  category: "Queue",
  aliases: ["q", "qp"],
  description: "Displays the music queue and current song.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);
    var support = client.config.links.support;
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;

    if (!player || !player.queue.current) {
      return message.reply({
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
                content: `-# Lemonify • Music • Requested by @${message.author.username}`
              }
            ]
          }
        ],
        flags: 32768
      });
    }

    if (player.queue.size === 0) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `### 📊 ${message.guild.name} Queue\n\n**Now Playing**\n[${player.queue.current.title}](${support}) - \`[${convertTime(player.queue.current.duration)}]\` - [${player.queue.current.requester}]`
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

    const queuedSongs = player.queue.map(
      (t, i) =>
        `\`${++i}.\` ${t.title} - \`[${convertTime(t.duration)}]\` - [${t.requester}]`
    );

    const mapping = load.chunk(queuedSongs, 10);
    const pages = mapping.map((s) => s.join("\n"));
    let page = args[0] ? parseInt(args[0]) : 1;
    if (isNaN(page) || page < 1) page = 1;
    if (page > pages.length) page = pages.length;
    page = page - 1;

    const getQueueContainer = (pageIndex, disableAll = false) => {
      const actionRow = {
        type: 1,
        components: [
          {
            type: 2,
            customId: "queue_prev",
            label: "Previous",
            style: 1,
            disabled: disableAll || pages.length <= 1
          },
          {
            type: 2,
            customId: "queue_stop",
            label: "Stop",
            style: 4,
            disabled: disableAll || pages.length <= 1
          },
          {
            type: 2,
            customId: "queue_next",
            label: "Next",
            style: 1,
            disabled: disableAll || pages.length <= 1
          }
        ]
      };

      const comps: any[] = [
        {
          type: 10,
          content: `### 📊 ${message.guild.name} Queue\n\n**Now Playing**\n[${player.queue.current.title}](${support}) - \`[${convertTime(player.queue.current.duration)}]\` - [${player.queue.current.requester}]\n\n**Queued Songs**\n${pages[pageIndex]}`
        },
        {
          type: 14,
          divider: true
        }
      ];

      if (pages.length > 1) {
        comps.push(actionRow);
        comps.push({
          type: 14,
          divider: true
        });
      }

      comps.push({
        type: 10,
        content: `-# Lemonify • Music • Page ${pageIndex + 1}/${pages.length} • Requested by @${message.author.username}`
      });

      return {
        components: [{
          type: 17,
          components: comps
        }]
      };
    };

    if (pages.length <= 1) {
      return message.reply({
        ...getQueueContainer(page),
        flags: 32768
      });
    }

    await buildPagination(message, getQueueContainer, pages.length, message.author.id, 60000 * 5);
  },
  options: [
        {
            name: "page",
            type: ApplicationCommandOptionType.Number,
            required: false,
            description: `The queue page number.`
        }
    ],

  run: async (client: any, interaction: any) => {

    const player = interaction.client.manager.get(interaction.guildId);
    var support = client.config.links.support;
    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;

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

    if (player.queue.size === 0) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `### 📊 ${interaction.guild.name} Queue\n\n**Now Playing**\n[${player.queue.current.title}](${support}) - \`[${convertTime(player.queue.current.duration)}]\` - [${player.queue.current.requester}]`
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

    const queuedSongs = player.queue.map(
      (t: any, i: number) =>
        `\`${++i}.\` ${t.title} - \`[${convertTime(t.duration)}]\` - [${t.requester}]`
    );

    const mapping = load.chunk(queuedSongs, 10);
    const pages = mapping.map((s) => s.join("\n"));
    let page = interaction.options.getNumber("page");
    if (!page) page = 1;
    if (page > pages.length) page = pages.length;
    if (page < 1) page = 1;
    page = page - 1;

    const getQueueContainer = (pageIndex: number, disableAll = false) => {
      const actionRow = {
        type: 1,
        components: [
          {
            type: 2,
            customId: "queue_prev",
            label: "Previous",
            style: 1,
            disabled: disableAll || pages.length <= 1
          },
          {
            type: 2,
            customId: "queue_stop",
            label: "Stop",
            style: 4,
            disabled: disableAll || pages.length <= 1
          },
          {
            type: 2,
            customId: "queue_next",
            label: "Next",
            style: 1,
            disabled: disableAll || pages.length <= 1
          }
        ]
      };

      const comps: any[] = [
        {
          type: 10,
          content: `### 📊 ${interaction.guild.name} Queue\n\n**Now Playing**\n[${player.queue.current.title}](${support}) - \`[${convertTime(player.queue.current.duration)}]\` - [${player.queue.current.requester}]\n\n**Queued Songs**\n${pages[pageIndex]}`
        },
        {
          type: 14,
          divider: true
        }
      ];

      if (pages.length > 1) {
        comps.push(actionRow);
        comps.push({
          type: 14,
          divider: true
        });
      }

      comps.push({
        type: 10,
        content: `-# Lemonify • Music • Page ${pageIndex + 1}/${pages.length} • Requested by @${interaction.user.username}`
      });

      return {
        components: [{
          type: 17,
          components: comps
        }]
      };
    };

    if (pages.length <= 1) {
      return interaction.reply({
        ...getQueueContainer(page),
        flags: 32768
      });
    }

    await buildPagination(interaction, getQueueContainer, pages.length, interaction.user.id, 60000 * 5);
  }
};
