import { ApplicationCommandOptionType } from "discord.js";
import { convertTime } from "../../utils/convert";
import { safeDestroy } from "../../utils/functions";

const sharedSearchLogic = async (client: any, context: any, query: string, isInteraction: boolean, author: any) => {
  const rcross = client.emoji.redcross;
  const gtick = client.emoji.greentick;
  const guildId = context.guildId || context.guild.id;

  let player = client.manager.get(guildId);
  if (!player) {
    player = await client.manager.create({
      guild: guildId,
      voiceChannel: context.member.voice.channel.id,
      textChannel: context.channel.id,
      volume: 80,
      selfDeafen: true,
    });
  }
  if (player && player.state !== "CONNECTED") await player.connect();

  const getPayload = (content: string, ephemeral = false) => {
    return {
      components: [{
        type: 17,
        components: [
          { type: 10, content },
          { type: 14, divider: true },
          { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
        ]
      }],
      flags: 32768 | (ephemeral ? 64 : 0)
    };
  };

  let msg: any;
  if (isInteraction) {
      await context.editReply(getPayload(`Searching For **${query}**, Please Wait`)).catch((e: any) => console.error("search.ts editReply error", e));
      msg = await context.fetchReply().catch(() => {});
  } else {
      msg = await context.reply(getPayload(`Searching For **${query}**, Please Wait`)).catch((e: any) => console.error("search.ts reply error", e));
  }

  const updateMsg = async (payload: any) => {
    try {
      if (isInteraction) {
        return await context.editReply(payload);
      } else {
        if (msg) {
          return await msg.edit(payload);
        }
      }
    } catch (e) {
      console.error("search.ts updateMsg error", e);
    }
  };

  let s;
  try {
    s = await player.search(query, author);
  } catch (error) {
    console.error(error);
    return updateMsg(getPayload(`${rcross} | An error occurred while searching.`));
  }

  switch (s.loadType) {
    case "NO_MATCHES": {
      if (!player.playing) await safeDestroy(client, player);
      return updateMsg(getPayload(`${rcross} | No search results found for **${query}**`));
    }
    case "TRACK_LOADED": {
      const t = s.tracks[0];
      const isIdle = !player.queue.current;
      player.queue.add(t);
      if (isIdle) await player.play();
      return updateMsg(getPayload(`${gtick} | **Track Queued**\n[${t.title}](${t.uri}) - \`[${convertTime(t.duration)}]\``));
    }
    case "SEARCH_RESULT": {
      const tracks = s.tracks.slice(0, 10);
      const searchResultsText = tracks.map((t: any, idx: number) => `\`${idx + 1}.\` [${t.title}](${t.uri}) - \`[${convertTime(t.duration)}]\``).join("\n");

      const selectOptions = tracks.map((t: any, index: number) => ({
        label: t.title.length > 100 ? `${t.title.slice(0, 97)}...` : t.title,
        value: `s${index + 1}`,
        description: `${convertTime(t.duration)}`,
      }));

      const getSearchContainer = (disableAll = false) => {
        const comps = [
          { type: 10, content: `### 🔍 Search Results\nSelect the track that you want to play:\n\n${searchResultsText}` },
          { type: 14, divider: true },
          { type: 10, content: `-# Lemonify • Music • Requested by @${author.username}` }
        ];

        const container = { type: 17, components: comps };

        if (!disableAll) {
          const actionRow = {
            type: 1,
            components: [{
              type: 3,
              customId: "track_select",
              placeholder: "Select a song...",
              options: selectOptions
            }]
          };
          return [container, actionRow];
        }

        return [container];
      };

      await updateMsg({ components: getSearchContainer(false), flags: 32768 });

      // Note: msg is the Message object for message commands, but for slash commands, msg is the InteractionResponse (if fetchReply: true).
      // If fetchReply failed, we'll try to use context.channel.createMessageComponentCollector but that might be buggy.
      const collectorTarget = isInteraction ? msg : msg;
      if (!collectorTarget || !collectorTarget.createMessageComponentCollector) return;

      const collector = collectorTarget.createMessageComponentCollector({
        filter: (f: any) => f.user.id === author.id,
        max: 1,
        time: 60000,
        idle: 30000
      });

      collector.on("end", async () => {
        await updateMsg({ components: getSearchContainer(true), flags: 32768 });
      });

      collector.on("collect", async (i: any) => {
        await i.deferUpdate().catch(() => {});
        if (player.state !== "CONNECTED") await player.connect();

        const index = parseInt(i.values[0].slice(1)) - 1;
        if (index >= 0 && index < tracks.length) {
          const chosenTrack = tracks[index];
          const isIdle = !player.queue.current;
          player.queue.add(chosenTrack);
          if (player.state === "CONNECTED" && isIdle) {
            await player.play();
          }
          await updateMsg(getPayload(`${gtick} | **Track Queued**\n[${chosenTrack.title}](${chosenTrack.uri}) - \`[${convertTime(chosenTrack.duration)}]\``));
        }
      });
      break;
    }
    case "PLAYLIST_LOADED": {
      const isIdle = !player.queue.current;
      player.queue.add(s.tracks);
      if (isIdle) player.play();
      return updateMsg(getPayload(`${gtick} | **Playlist Queued**\n[${s.playlist.name}](${query})`));
    }
  }
};

export default {
  name: "search",
  cooldown: { user: 5, guild: 0 },
  description: "To search the Song you want to play",
  category: "Discovery",
  aliases: [],
  usage: "Please Provide The `<Song URL or Name>` To Search",
  args: true,
  userPrems: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: any, args: any[], client: any) => {
    try {
      const search = args.join(" ");
      if (!search) return;
      await sharedSearchLogic(client, message, search, false, message.author);
    } catch (error) {
      console.error("[Search Command Error]:", error);
    }
  },
  options: [
    {
      name: "query",
      description: "The name or URL of the song to search.",
      required: true,
      type: ApplicationCommandOptionType.String
    }
  ],
  run: async (client: any, interaction: any) => {
    try {
      await interaction.deferReply({ flags: 32768 }).catch(() => {});
      const query = interaction.options.getString("query");
      await sharedSearchLogic(client, interaction, query, true, interaction.user);
    } catch (error) {
      console.error("[Search Slash Error]:", error);
    }
  }
};
