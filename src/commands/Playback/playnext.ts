import {  PermissionsBitField, ApplicationCommandOptionType } from "discord.js";
import { convertTime } from "../../utils/convert";
import { safeDestroy } from "../../utils/functions"; 

const sharedPlayNextLogic = async (client: any, context: any, search: string, isInteraction: boolean, author: any) => {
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

  const getPayload = (content: string, ephemeral = false) => ({
    components: [{ type: 17, components: [
      { type: 10, content },
      { type: 14, divider: true },
      { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
    ]}],
    flags: 32768 | (ephemeral ? 64 : 0)
  });

  const msg = await (isInteraction 
    ? context.reply({ ...getPayload(`Searching For **${search}**, Please Wait...`), withResponse: true }).catch((e: any) => console.error("Reply error:", e))
    : context.reply(getPayload(`Searching For **${search}**, Please Wait...`)).catch((e: any) => console.error("Reply error:", e))
  );

  const updateMsg = async (payload: any) => {
    try {
      if (isInteraction) return await context.editReply(payload);
      if (msg) {
        return await msg.edit(payload);
      }
    } catch (e) {
      console.error("updateMsg error:", e);
    }
  };

  let res;
  try {
    res = await player.search(search, author);
    if (!player) {
      return updateMsg(getPayload(`${rcross} | Nothing Is Playing Right Now`));
    }
    if (res.loadType === "LOAD_FAILED") {
      if (!player.queue.current) await safeDestroy(client, player);
      throw res.exception;
    }
  } catch (err: any) {
    console.error(err);
    return updateMsg(getPayload(`${rcross} | There Was An Error: ${err.message}`));
  }

  switch (res.loadType) {
    case "NO_MATCHES":
      if (!player.queue.current) await safeDestroy(client, player);
      return updateMsg(getPayload(`${rcross} | **No Results Found**`));

    case "TRACK_LOADED":
    case "SEARCH_RESULT": {
      const track = res.tracks[0];
      if (!track) {
        if (!player.queue.current) await safeDestroy(client, player);
        return updateMsg(getPayload(`${rcross} | **No results were found.**`));
      }
      const isIdle = !player.queue.current;
      
      // PlayNext logic: insert at the beginning of the queue
      player.queue.unshift(track);
      
      if (isIdle) await player.play();

      if (!isInteraction) {
        const emojiId = client.emoji.play.match(/:(\d+)>/)?.[1];
        if (emojiId) context.react(emojiId).catch(() => {});
      }

      const msgText = isIdle
        ? `${gtick} | **Started Playing**\n[${track.title}](${track.uri ?? search}) - \`[${convertTime(track.duration)}]\``
        : `${gtick} | **Playing Next**\n**[${track.title}](${track.uri ?? search})** - \`[${convertTime(track.duration)}]\``;
      
      return updateMsg(getPayload(msgText, !isInteraction));
    }

    case "PLAYLIST_LOADED": {
      const isIdle = !player.queue.current;
      
      // PlayNext logic: insert entire playlist at the beginning
      player.queue.splice(0, 0, ...res.tracks);
      
      if (isIdle) await player.play();

      if (!isInteraction) {
        const emojiId = client.emoji.playlist.match(/:(\d+)>/)?.[1];
        if (emojiId) context.react(emojiId).catch(() => {});
      }

      const playlistName = res.playlist?.name ?? res.playlistName ?? "Unknown Playlist";
      const playlistDuration = res.playlist?.duration ?? res.tracks.reduce((acc: number, track: any) => acc + (track.duration || track.length || 0), 0);

      return updateMsg(getPayload(`${gtick} | **Playlist Queued to Play Next**\n[${playlistName}](${search}) - \`[${convertTime(playlistDuration)}]\``, !isInteraction));
    }
  }
};

export default {
  name: "playnext",
  cooldown: { user: 5, guild: 0 },
  category: "Playback",
  aliases: ["pn"],
  description: "Adds a song to play immediately after the current one.",
  args: true,
  usage: "Please Provide The `<Song URL or Name>` To Play Next",
  userPerms: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    try {
      const search = args.join(" ");
      await sharedPlayNextLogic(client, message, search, false, message.author);
    } catch (error) {
      console.error("[PlayNext Command Error]:", error);
    }
  },
  options: [
    {
      name: "input",
      description: "Song name or URL to play next.",
      required: true,
      type: ApplicationCommandOptionType.String,
    },
  ],
  run: async (client: any, interaction: any) => {
    try {
      const search = interaction.options.getString("input");
      await sharedPlayNextLogic(client, interaction, search, true, interaction.user);
    } catch (error) {
      console.error("[PlayNext Slash Error]:", error);
    }
  }
};
