import { ApplicationCommandOptionType } from "discord.js";
import { convertTime } from "../../utils/convert";

const sharedPlayNowLogic = async (client: any, context: any, search: string, isInteraction: boolean, author: any) => {
  const gtick = client.emoji.greentick;
  const rcross = client.emoji.redcross;
  const support = client.config.links.support;
  const guildId = context.guildId || context.guild.id;

  let player = client.manager.get(guildId);
  if (!player) {
    player = await client.manager.create({
      guild: guildId,
      voiceChannel: context.member.voice.channel.id,
      textChannel: context.channel.id,
      selfDeafen: true,
      volume: 80,
    });
  }

  if (player.state !== "CONNECTED") await player.connect();

  let res;
  try {
    res = await player.search(search, author);
    if (!player) {
      const payload = {
        components: [{ type: 17, components: [
          { type: 10, content: `${rcross} | Nothing Is Playing Right Now` },
          { type: 14, divider: true },
          { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
        ]}], flags: 32768
      };
      return context.reply(payload);
    }
    if (res.loadType === "LOAD_FAILED") {
      if (!player.queue.current) player.destroy();
      throw res.exception;
    }
  } catch (err: any) {
    console.error(err);
    const payload = {
      components: [{ type: 17, components: [
        { type: 10, content: `${rcross} | There Was An Error: ${err.message}` },
        { type: 14, divider: true },
        { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
      ]}], flags: 32768
    };
    return context.reply(payload);
  }

  const sendResponse = async (content: string, ephemeral = false) => {
    const payload: any = {
      components: [{ type: 17, components: [
        { type: 10, content: content },
        { type: 14, divider: true },
        { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
      ]}],
      flags: 32768 | (ephemeral ? 64 : 0)
    };
    
    if (isInteraction) {
      return context.reply(payload);
    } else {
      const m = await context.reply(payload);
      if (ephemeral) setTimeout(() => m.delete().catch(() => {}), 5000);
      return m;
    }
  };

  switch (res.loadType) {
    case "NO_MATCHES":
      if (!player.queue.current) player.destroy();
      return sendResponse(`${rcross} | **No Results Found**`);

    case "TRACK_LOADED":
    case "SEARCH_RESULT": {
      const track = res.tracks[0];
      if (!track) {
        if (!player.queue.current) player.destroy();
        return sendResponse(`${rcross} | **No results were found.**`);
      }
      const isIdle = !player.queue.current;
      player.queue.unshift(track);
      if (isIdle) {
        await player.play();
      } else {
        player.stop();
      }

      if (!isInteraction) {
        const emojiId = client.emoji.play.match(/:(\d+)>/)?.[1];
        if (emojiId) context.react(emojiId).catch(() => {});
      }

      return sendResponse(`${gtick} | **Playing Now**\n[${track.title}](${track.uri ?? search}) - \`[${convertTime(track.duration)}]\``, !isInteraction);
    }

    case "PLAYLIST_LOADED": {
      const isIdle = !player.queue.current;
      for (let i = res.tracks.length - 1; i >= 0; i--) {
        player.queue.unshift(res.tracks[i]);
      }
      if (isIdle) {
        await player.play();
      } else {
        player.stop();
      }

      if (!isInteraction) {
        const emojiId = client.emoji.playlist.match(/:(\d+)>/)?.[1];
        if (emojiId) context.react(emojiId).catch(() => {});
      }

      const playlistName = res.playlist?.name ?? res.playlistName ?? "Unknown Playlist";
      const playlistDuration = res.playlist?.duration ?? res.tracks.reduce((acc: number, track: any) => acc + (track.duration || track.length || 0), 0);

      return sendResponse(`${gtick} | **Playing Playlist Now**\n[${playlistName}](${search}) - \`[${convertTime(playlistDuration)}]\``, !isInteraction);
    }
  }
};

export default {
  name: "playnow",
  cooldown: { user: 5, guild: 0 },
  aliases: ["pnw"],
  category: "Playback",
  description: "Play a song immediately, skipping the current one.",
  args: true,
  usage: "Please Provide The `<Song URL or Name>` To Play Now",
  userPerms: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: any, args: any[], client: any) => {
    try {
      const search = args.join(" ");
      await sharedPlayNowLogic(client, message, search, false, message.author);
    } catch (error) {
      console.error("[Playnow Command Error]:", error);
    }
  },
  options: [
    {
      name: "input",
      description: "Song name or URL to play immediately.",
      required: true,
      type: ApplicationCommandOptionType.String,
    },
  ],
  run: async (client: any, interaction: any) => {
    try {
      const search = interaction.options.getString("input");
      await sharedPlayNowLogic(client, interaction, search, true, interaction.user);
    } catch (error) {
      console.error("[Playnow Slash Error]:", error);
    }
  }
};
