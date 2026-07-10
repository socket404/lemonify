import { ActionRowBuilder,ButtonBuilder,ButtonStyle } from "discord.js";

export default {
  name: "autoplay",
    cooldown: { user: 3, guild: 0 },
  aliases: ["ap", "relatedsongs"],
  category: "Playback",
  description: "Toggle music autoplay.",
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

    if (!player || !player.queue.current) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Please play a song before using this command.`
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

    const uri = player.queue.current.uri;
    if (!(uri.includes("youtube.") || uri.includes("youtu.be"))) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Autoplay Feature Is Currently **Not Available** For This Source`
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

    const autoplay = player.get("autoplay");

    if (autoplay) {
      player.set("autoplay", false);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});

      // React to user's message
      const emojiId = client.emoji.autoplay.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      const reply = await message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Autoplay Is Now **Disabled**`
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
    } else {
      const identifier = player.queue.current.identifier;
      player.set("autoplay", true);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      player.set("requester", client.user);
      player.set("identifier", identifier);

      (async () => {
        if (player.queue.length === 0) {
          const search = `https://www.youtube.com/watch?v=${identifier}&list=RD${identifier}`;
          const res = await player.search(search, message.author);
          if (res && res.tracks && res.tracks.length > 0) {
            player.queue.add(
              res.tracks[Math.floor(Math.random() * res.tracks.length) ?? 1]
            );
            if (!player.playing && !player.paused && !player.queue.current) {
              await player.play();
            }
          }
        }
      })().catch(() => {});

      // React to user's message
      const emojiId = client.emoji.autoplay.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      const reply = await message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${gtick} | Autoplay Is Now **Enabled**`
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
  },

  run: async (client: any, interaction: any) => {
    const player = client.manager.get(interaction.guild.id);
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
                content: `${rcross} | Please play a song before using this command.`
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
        flags: 64 | 32768
      });
    }

    const uri = player.queue.current.uri;
    if (!(uri.includes("youtube.") || uri.includes("youtu.be"))) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Autoplay Feature Is Currently **Not Available** For This Source`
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
        flags: 64 | 32768
      });
    }

    
    const autoplay = player.get("autoplay");

    if (autoplay) {
      player.set("autoplay", false);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Autoplay Is Now **Disabled**`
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
    } else {
      const identifier = player.queue.current.identifier;
      player.set("autoplay", true);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      player.set("requester", client.user);
      player.set("identifier", identifier);

      // Reply instantly with V2 container to avoid 3s timeout
      await interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${gtick} | Autoplay Is Now **Enabled**`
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
      }).catch(() => {});

      // Run heavy YouTube Mix search in the background
      (async () => {
        if (player.queue.length === 0) {
          const search = `https://www.youtube.com/watch?v=${identifier}&list=RD${identifier}`;
          const res = await player.search(search, interaction.user);
          if (res && res.tracks && res.tracks.length > 0) {
            player.queue.add(
              res.tracks[Math.floor(Math.random() * res.tracks.length) ?? 1]
            );
            if (!player.playing && !player.paused && !player.queue.current) {
              await player.play();
            }
          }
        }
      })().catch(() => {});
      
      return;
    }
  }
};

