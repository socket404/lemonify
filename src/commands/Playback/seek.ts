import { ApplicationCommandOptionType } from "discord.js";
import { convertTime, convertHmsToMs } from "../../utils/convert";
import ms from "ms";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "seek",
    cooldown: { user: 5, guild: 0 },
  category: "Playback",
  description: "Seek the currently playing song.",
  userPrems: [],
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  usage: "<time: 10s || 10m || 10h || HH:mm:ss || mm:ss>",

  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);
    const time = args.join(" ");
    let durationMs = 0;
    try {
      if (/^[0-9 :.-]+$/.test(time)) {
        durationMs = convertHmsToMs(time);
      } else {
        durationMs = ms(time);
      }
    } catch {
      durationMs = NaN;
    }

    if (isNaN(durationMs) || durationMs < 0) {
      return sendError(message, `Invalid time format. Please use one of the following formats:\n\n- Seconds: \`10s\`\n- Minutes: \`10m\`\n- Hours: \`10h\`\n- HH:mm:ss or mm:ss: \`1:30\``);
    }

    const position = player.position;
    const duration = player.queue.current.duration;
    const song = player.queue.current;

    if (durationMs <= duration) {
      player.seek(durationMs);

      // Run card updates in the background to avoid blocking the command response
      (async () => {
        const { queueUpdate } = require("../../utils/playerUpdateManager");
        await queueUpdate(client, player);
        if (player.nowPlayingMessage) {
          const { generatePlayerCard } = require("../../utils/playerCard");
          const attachment = await generatePlayerCard(client, player, player.queue.current);
          await player.nowPlayingMessage.edit({ files: [attachment] }).catch(() => {});
        }
      })().catch(() => {});

      const emojiId = client.emoji.greentick.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      const isForward = durationMs > position;
      return sendSuccess(message, `**${isForward ? "Forward" : "Rewind"}**\n[${song.title}](${song.uri})\n\`${convertTime(durationMs)} / ${convertTime(duration)}\``, "greentick");
    } else {
      return sendError(message, `Seek duration exceeds song duration.\nRequested: \`${convertTime(durationMs)}\`\nSong duration: \`${convertTime(duration)}\``);
    }
  },

  options: [
    {
      name: "time",
      description: "Time to seek to (e.g., 10s, 10m, 1:30)",
      required: true,
      type: ApplicationCommandOptionType.String,
    },
  ],

  run: async (client: any, interaction: any, prefix: any) => {
    const time = interaction.options.getString("time");
    const player = interaction.client.manager.get(interaction.guildId);

    let durationMs = 0;
    try {
      if (/^[0-9 :.-]+$/.test(time)) {
        durationMs = convertHmsToMs(time);
      } else {
        durationMs = ms(time);
      }
    } catch {
      durationMs = NaN;
    }

    if (isNaN(durationMs) || durationMs < 0) {
      return sendError(interaction, `Invalid time format. Please use one of the following formats:\n\n- Seconds: \`10s\`\n- Minutes: \`10m\`\n- Hours: \`10h\`\n- HH:mm:ss or mm:ss: \`1:30\``);
    }

    const position = player.position;
    const duration = player.queue.current.duration;
    const song = player.queue.current;

    if (durationMs <= duration) {
      player.seek(durationMs);

      // Run card updates in the background to avoid blocking the command response
      (async () => {
        const { queueUpdate } = require("../../utils/playerUpdateManager");
        await queueUpdate(client, player);
        if (player.nowPlayingMessage) {
          const { generatePlayerCard } = require("../../utils/playerCard");
          const attachment = await generatePlayerCard(client, player, player.queue.current);
          await player.nowPlayingMessage.edit({ files: [attachment] }).catch(() => {});
        }
      })().catch(() => {});

      const isForward = durationMs > position;
      return sendSuccess(interaction, `**${isForward ? "Forward" : "Rewind"}**\n[${song.title}](${song.uri})\n\`${convertTime(durationMs)} / ${convertTime(duration)}\``, "greentick");
    } else {
      return sendError(interaction, `Seek duration exceeds song duration.\nRequested: \`${convertTime(durationMs)}\`\nSong duration: \`${convertTime(duration)}\``);
    }
  }
};
