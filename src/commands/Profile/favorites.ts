import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, StringSelectMenuBuilder } from "discord.js";
import { KazagumoTrack } from "kazagumo";
import { prisma } from "../../db";
import { convertTime } from "../../utils/convert";

export default {
  name: "favorites",
    cooldown: { user: 5, guild: 0 },
  category: "Profile",
  aliases: ["favs", "fav"],
  description: "Manage your personal globally saved favorites library.",
  args: false,
  usage: "[play | remove | clear | stats | search]",
  owner: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    
    const subcommand = args[0] ? args[0].toLowerCase() : null;
    const userId = message.author.id;

    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;
    const loadEmoji = client.emoji.loading;
    const favEmoji = client.emoji.playlist;

    const reactEmoji = favEmoji ? favEmoji.replace(/<a?:[a-zA-Z0-9_]+:/g, "").replace(">", "") : null;
    if (reactEmoji) message.react(reactEmoji).catch(() => {});

    const sendV2 = async (content: string, autoDelete: boolean = true) => {
      const payload = {
        components: [{
          type: 17,
          components: [{ type: 10, content }]
        }],
        flags: 32768
      };
      const reply = await message.reply(payload);
      if (autoDelete) {
        setTimeout(() => reply.delete().catch(() => {}), 5000);
      }
      return reply;
    };

    let favorites: any[] = [];
    try {
      favorites = await prisma.favoriteSong.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });
    } catch (e) {
      return sendV2(`${loadEmoji} | Database updating... Please ask the owner to run \`npx prisma db push\`.`);
    }

    if (!favorites || favorites.length === 0) {
      return sendV2(`${favEmoji} | You don't have any Favorites yet! Click the ${favEmoji} button on any playing song to save it.`);
    }

    // Subcommand: STATS
    if (subcommand === "stats") {
      const totalDurationMs = favorites.reduce((acc, curr) => acc + Number(curr.length || 0), 0);
      const totalDuration = convertTime(totalDurationMs);
      const avgDuration = convertTime(Math.round(totalDurationMs / favorites.length));
      
      const sourceCounts = favorites.reduce((acc, curr) => {
        acc[curr.source] = (acc[curr.source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const topSource = Object.entries(sourceCounts).sort((a: any, b: any) => b[1] - a[1])[0];

      const artistCounts = favorites.reduce((acc, curr) => {
        const author = curr.author || "Unknown";
        acc[author] = (acc[author] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const topArtist = Object.entries(artistCounts).sort((a: any, b: any) => b[1] - a[1])[0];

      const oldest = favorites[favorites.length - 1];

      const reply = await message.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `### ${favEmoji} Favorites Statistics for ${message.author.username}` },
            { type: 14, divider: true },
            { type: 10, content: `> **Total Tracks:** \`${favorites.length} / 1000\`\n> **Total Duration:** \`${totalDuration}\` (Avg: \`${avgDuration}\`)\n> **Top Source:** \`${topSource[0]}\` (${topSource[1]} tracks)\n> **Top Artist:** \`${topArtist[0]}\` (${topArtist[1]} tracks)` },
            { type: 14, divider: true },
            { type: 10, content: `> **Latest Addition:** [${favorites[0].title}](${favorites[0].uri})\n> **Oldest Addition:** [${oldest.title}](${oldest.uri})` }
          ]
        }],
        flags: 32768
      });
      setTimeout(() => reply.delete().catch(() => {}), 15000);
      return;
    }

    // Subcommand: CLEAR
    if (subcommand === "clear") {
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("fav_clear_confirm").setLabel("Confirm Wipe").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("fav_clear_cancel").setLabel("Cancel").setStyle(ButtonStyle.Secondary)
      );

      const m = await message.reply({
        components: [
          { type: 17, components: [{ type: 10, content: `⚠️ | Are you sure you want to permanently delete all **${favorites.length}** favorites?` }] } as any,
          row
        ],
        flags: 32768
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30000 });
      collector.on("collect", async (int: any) => {
        if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
        
        
        if (int.customId === "fav_clear_confirm") {
          await prisma.favoriteSong.deleteMany({ where: { userId } });
          await int.editReply({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Successfully wiped all your favorites.` }] }] });
        } else {
          await int.editReply({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Cancelled library wipe.` }] }] });
        }
        collector.stop();
      });
      return;
    }

    // Subcommand: REMOVE
    if (subcommand === "remove") {
      const query = args.slice(1).join(" ");
      if (!query) return sendV2(`${rcross} | Please provide the name or the list number of the song to remove.`);

      const numQuery = Number(query);
      if (!isNaN(numQuery) && numQuery > 0 && numQuery <= favorites.length) {
        // Remove by number
        const toRemove = favorites[numQuery - 1];
        await prisma.favoriteSong.delete({ where: { id: toRemove.id } });
        return sendV2(`${gtick} | Removed **${toRemove.title}** (Song #${numQuery}) from your favorites.`);
      }

      // Fallback to searching by string
      const results = favorites.filter(f => f.title.toLowerCase().includes(query.toLowerCase()));
      if (results.length === 0) return sendV2(`${rcross} | Could not find any favorite matching \`${query}\`.`);

      if (results.length === 1) {
        await prisma.favoriteSong.delete({ where: { id: results[0].id } });
        return sendV2(`${gtick} | Removed **${results[0].title}** from your favorites.`);
      }

      const options = results.slice(0, 25).map((f, i) => ({
        label: f.title.substring(0, 100),
        description: `Source: ${f.source}`,
        value: `rm_fav_${f.id}`
      }));

      const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("select_remove_fav")
          .setPlaceholder("Select a song to remove...")
          .addOptions(options)
      );

      const m = await message.update({
        components: [
          { type: 17, components: [{ type: 10, content: `### 🗑️ Multiple Matches Found\nPlease select the specific song you wish to remove from your favorites:` }] } as any,
          selectMenu
        ]
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });
      collector.on("collect", async (int: any) => {
        if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
        const favId = parseInt(int.values[0].replace("rm_fav_", ""));
        const toRemove = favorites.find(f => f.id === favId);
        if (toRemove) {
          await prisma.favoriteSong.delete({ where: { id: toRemove.id } });
          await int.update({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Removed **${toRemove.title}** from your favorites.` }] }] });
        }
        collector.stop();
      });
      collector.on("end", () => {
        m.delete().catch(() => {});
      });
      return;
    }

    // Subcommand: SEARCH
    if (subcommand === "search") {
      const query = args.slice(1).join(" ");
      if (!query) return sendV2(`${rcross} | Please provide a search term.`);

      const results = favorites.filter(f => f.title.toLowerCase().includes(query.toLowerCase()));
      if (results.length === 0) return sendV2(`${rcross} | No favorites found matching \`${query}\`.`);

      const options = results.slice(0, 25).map((f, i) => ({
        label: f.title.substring(0, 100),
        description: `Queue this song directly.`,
        value: `play_fav_${f.id}`
      }));

      const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("select_play_fav")
          .setPlaceholder(`Found ${results.length} matches...`)
          .addOptions(options)
      );

      const m = await message.update({
        components: [
          { type: 17, components: [{ type: 10, content: `### 🔍 Search Results for "${query}"\nSelect a song from the dropdown to play it instantly!` }] } as any,
          selectMenu
        ]
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });
      collector.on("collect", async (int: any) => {
        if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
        const favId = parseInt(int.values[0].replace("play_fav_", ""));
        const toPlay = favorites.find(f => f.id === favId);
        if (toPlay) {
          let player = client.manager.get(message.guild.id);
          if (!player) {
            const { channel } = message.member.voice;
            if (!channel) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | You must be in a voice channel!` }] }] });
            player = await client.manager.create({
              guild: message.guild.id, voiceChannel: channel.id, textChannel: message.channel.id, volume: 80, selfDeafen: true,
            });
          }
          if (player.state !== "CONNECTED") await player.connect();

          const rawTrack = new KazagumoTrack({
            encoded: "",
            pluginInfo: {},
            info: {
              title: toPlay.title, identifier: toPlay.identifier, author: toPlay.author, length: Number(toPlay.length),
              isStream: false, isSeekable: true, uri: toPlay.uri, sourceName: toPlay.source, position: 0
            }
          }, message.author);

          player.queue.add(rawTrack);
          if (!player.playing && !player.paused && player.queue.size === 1) await player.play();

          await int.update({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Queued **${toPlay.title}** from your favorites!` }] }] });
        }
        collector.stop();
      });
      collector.on("end", () => {
        m.delete().catch(() => {});
      });
      return;
    }

    // Subcommand: PLAY
    if (subcommand === "play") {
      const { channel } = message.member.voice;
      if (!channel) return sendV2(`${rcross} | You must be in a voice channel!`);

      let player = client.manager.get(message.guild.id);
      if (!player) {
        player = await client.manager.create({
          guild: message.guild.id,
          voiceChannel: channel.id,
          textChannel: message.channel.id,
          selfDeafen: true,
          volume: 80,
        });
      }
      if (player.state !== "CONNECTED") await player.connect();

      let tracksToQueue = [...favorites];
      const batchLimit = Math.min(tracksToQueue.length, 500); 
      let loadedCount = 0;
      let startedPlaying = false;
      
      for (let i = 0; i < batchLimit; i++) {
        const song = tracksToQueue[i];
        
        const rawTrack = new KazagumoTrack({
          encoded: "",
          pluginInfo: {},
          info: {
            title: song.title,
            identifier: song.identifier,
            author: song.author,
            length: Number(song.length),
            isStream: false,
            isSeekable: true,
            uri: song.uri,
            sourceName: song.source,
            position: 0
          }
        }, message.author);

        player.queue.add(rawTrack);
        loadedCount++;
        
        if (!player.playing && !player.paused && !startedPlaying) {
          await player.play();
          startedPlaying = true;
        }
      }

      return sendV2(`${gtick} | Successfully batch queued **${loadedCount}** Favorites instantly!`);
    }

    // DEFAULT VIEW (LIST)
    const tracksPerPage = 10;
    const pages = Math.ceil(favorites.length / tracksPerPage);
    let currentPage = 0;
    let showingSubcommands = false;

    const generateFavsContainer = (pageIndex: number) => {
      if (showingSubcommands) {
        return {
          type: 17,
          components: [
            { type: 10, content: `### ${client.emoji.info} Favorites Subcommands\n\n> **play:** Instantly queue all your favorites.\n> **stats:** View rich statistics about your library.\n> **search <name>:** Find and instantly play a specific song.\n> **remove <name/number>:** Remove a specific song from your favorites.\n> **clear:** Delete your entire favorites library.` }
          ]
        };
      }

      const start = pageIndex * tracksPerPage;
      const end = start + tracksPerPage;
      const tracks = favorites.slice(start, end);

      let text = `### ${favEmoji} Your Favorites Library\nUse \`${prefix}favorites play\` to queue them!\n\n`;

      tracks.forEach((track: any, index: number) => {
        const trackNum = start + index + 1;
        const title = track.title.length > 50 ? track.title.substring(0, 50) + "..." : track.title;
        text += `**${trackNum}.** [${title}](${track.uri}) \`[${convertTime(Number(track.length))}]\`\n`;
      });

      text += `\n-# Page ${pageIndex + 1} of ${pages} | Total: ${favorites.length} / 1000`;

      return {
        type: 17,
        components: [
          { type: 10, content: text }
        ]
      };
    };

    const generateButtons = (pageIndex: number) => {
      if (showingSubcommands) {
        return new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("fav_back")
            .setLabel("Back to Library")
            .setEmoji(client.emoji.previous)
            .setStyle(ButtonStyle.Primary)
        );
      }

      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("fav_prev")
          .setEmoji(client.emoji.previous)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === 0),
        new ButtonBuilder()
          .setCustomId("fav_close")
          .setEmoji(client.emoji.stop)
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("fav_next")
          .setEmoji(client.emoji.skip)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === pages - 1),
        new ButtonBuilder()
          .setCustomId("fav_subcmds")
          .setLabel("Subcommands")
          .setEmoji(client.emoji.info)
          .setStyle(ButtonStyle.Primary)
      );
    };

    const m = await message.update({
      components: [generateFavsContainer(currentPage) as any, generateButtons(currentPage)]
    });

    const collector = m.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000
    });

    collector.on("collect", async (interaction: any) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.update({
          components: [{ type: 17, components: [{ type: 10, content: `${rcross} | This is not your library!` }] }]
        });
      }

      

      if (interaction.customId === "fav_prev" && currentPage > 0) currentPage--;
      if (interaction.customId === "fav_next" && currentPage < pages - 1) currentPage++;
      if (interaction.customId === "fav_close") {
        collector.stop();
        return;
      }
      if (interaction.customId === "fav_subcmds") {
        showingSubcommands = true;
      }
      if (interaction.customId === "fav_back") {
        showingSubcommands = false;
      }

      await interaction.update({
        components: [generateFavsContainer(currentPage) as any, generateButtons(currentPage)]
      });
    });

    collector.on("end", () => {
      m.delete().catch(() => {});
    });
  },

  options: [
    {
      name: "list",
      description: "View your personal globally saved favorites library.",
      type: 1 
    },
    {
      name: "play",
      description: "Batch queue your entire favorites library.",
      type: 1
    },
    {
      name: "stats",
      description: "View statistics about your favorites library.",
      type: 1
    },
    {
      name: "clear",
      description: "Wipe your entire favorites library.",
      type: 1
    },
    {
      name: "remove",
      description: "Remove a specific song from your favorites.",
      type: 1,
      options: [{ name: "query", description: "Name or Number of the song to remove.", type: 3, required: true }]
    },
    {
      name: "search",
      description: "Search for a specific song in your favorites.",
      type: 1,
      options: [{ name: "query", description: "Search query.", type: 3, required: true }]
    }
  ],

  run: async (client: any, interaction: any) => {
    const subcommand = interaction.options.getSubcommand(false) || "list";
    const userId = interaction.user.id;

    const gtick = client.emoji.greentick;
    const rcross = client.emoji.redcross;
    const loadEmoji = client.emoji.loading;
    const favEmoji = client.emoji.playlist;

    const sendSlashV2 = async (content: string) => {
      const payload = {
        components: [{
          type: 17,
          components: [{ type: 10, content }]
        }],
        flags: 32768 | 64
      };
      if (interaction.deferred || interaction.replied) return;
      return await interaction.reply(payload);
    };

    let favorites: any[] = [];
    try {
      favorites = await prisma.favoriteSong.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });
    } catch (e) {
      return sendSlashV2(`${loadEmoji} | Database updating... Please ask the owner to run \`npx prisma db push\`.`);
    }

    if (!favorites || favorites.length === 0) {
      return sendSlashV2(`${favEmoji} | You don't have any Favorites yet! Click the ${favEmoji} button on any playing song to save it.`);
    }

    // Subcommand: STATS
    if (subcommand === "stats") {
      const totalDurationMs = favorites.reduce((acc, curr) => acc + Number(curr.length || 0), 0);
      const totalDuration = convertTime(totalDurationMs);
      const avgDuration = convertTime(Math.round(totalDurationMs / favorites.length));
      
      const sourceCounts = favorites.reduce((acc, curr) => {
        acc[curr.source] = (acc[curr.source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const topSource = Object.entries(sourceCounts).sort((a: any, b: any) => b[1] - a[1])[0];

      const artistCounts = favorites.reduce((acc, curr) => {
        const author = curr.author || "Unknown";
        acc[author] = (acc[author] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const topArtist = Object.entries(artistCounts).sort((a: any, b: any) => b[1] - a[1])[0];

      const oldest = favorites[favorites.length - 1];

      const payload = {
        components: [{
          type: 17,
          components: [
            { type: 10, content: `### ${favEmoji} Favorites Statistics for ${interaction.user.username}` },
            { type: 14, divider: true },
            { type: 10, content: `> **Total Tracks:** \`${favorites.length} / 1000\`\n> **Total Duration:** \`${totalDuration}\` (Avg: \`${avgDuration}\`)\n> **Top Source:** \`${topSource[0]}\` (${topSource[1]} tracks)\n> **Top Artist:** \`${topArtist[0]}\` (${topArtist[1]} tracks)` },
            { type: 14, divider: true },
            { type: 10, content: `> **Latest Addition:** [${favorites[0].title}](${favorites[0].uri})\n> **Oldest Addition:** [${oldest.title}](${oldest.uri})` }
          ]
        }],
        flags: 32768 | 64
      };
      return interaction.reply(payload);
    }

    // Subcommand: CLEAR
    if (subcommand === "clear") {
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("fav_clear_confirm").setLabel("Confirm Wipe").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("fav_clear_cancel").setLabel("Cancel").setStyle(ButtonStyle.Secondary)
      );

      const m = await interaction.update({
        components: [
          { type: 17, components: [{ type: 10, content: `⚠️ | Are you sure you want to permanently delete all **${favorites.length}** favorites?` }] } as any,
          row
        ],
        withResponse: true
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30000 });
      if (collector) {
        collector.on("collect", async (int: any) => {
          if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
          
          
          if (int.customId === "fav_clear_confirm") {
            await prisma.favoriteSong.deleteMany({ where: { userId } });
            await int.editReply({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Successfully wiped all your favorites.` }] }] });
          } else {
            await int.editReply({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Cancelled library wipe.` }] }] });
          }
          collector.stop();
        });
      }
      return;
    }

    // Subcommand: REMOVE
    if (subcommand === "remove") {
      const query = interaction.options.getString("query");
      const numQuery = Number(query);

      if (!isNaN(numQuery) && numQuery > 0 && numQuery <= favorites.length) {
        const toRemove = favorites[numQuery - 1];
        await prisma.favoriteSong.delete({ where: { id: toRemove.id } });
        return sendSlashV2(`${gtick} | Removed **${toRemove.title}** (Song #${numQuery}) from your favorites.`);
      }

      const results = favorites.filter((f: any) => f.title.toLowerCase().includes(query.toLowerCase()));
      if (results.length === 0) return sendSlashV2(`${rcross} | Could not find any favorite matching \`${query}\`.`);

      if (results.length === 1) {
        await prisma.favoriteSong.delete({ where: { id: results[0].id } });
        return sendSlashV2(`${gtick} | Removed **${results[0].title}** from your favorites.`);
      }

      const options = results.slice(0, 25).map((f, i) => ({
        label: f.title.substring(0, 100),
        description: `Source: ${f.source}`,
        value: `sl_rm_fav_${f.id}`
      }));

      const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("sl_select_remove_fav")
          .setPlaceholder("Select a song to remove...")
          .addOptions(options)
      );

      const m = await interaction.update({
        components: [
          { type: 17, components: [{ type: 10, content: `### 🗑️ Multiple Matches Found\nPlease select the specific song you wish to remove from your favorites:` }] } as any,
          selectMenu
        ],
        withResponse: true
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });
      if (collector) {
        collector.on("collect", async (int: any) => {
          if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
          const favId = parseInt(int.values[0].replace("sl_rm_fav_", ""));
          const toRemove = favorites.find(f => f.id === favId);
          if (toRemove) {
            await prisma.favoriteSong.delete({ where: { id: toRemove.id } });
            await int.update({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Removed **${toRemove.title}** from your favorites.` }] }], flags: 32768 | 64 });
          }
          collector.stop();
        });
      }
      return;
    }

    // Subcommand: SEARCH
    if (subcommand === "search") {
      const query = interaction.options.getString("query");
      const results = favorites.filter((f: any) => f.title.toLowerCase().includes(query.toLowerCase()));
      if (results.length === 0) return sendSlashV2(`${rcross} | No favorites found matching \`${query}\`.`);

      const options = results.slice(0, 25).map((f, i) => ({
        label: f.title.substring(0, 100),
        description: `Queue this song directly.`,
        value: `sl_play_fav_${f.id}`
      }));

      const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("sl_select_play_fav")
          .setPlaceholder(`Found ${results.length} matches...`)
          .addOptions(options)
      );

      const m = await interaction.update({
        components: [
          { type: 17, components: [{ type: 10, content: `### 🔍 Search Results for "${query}"\nSelect a song from the dropdown to play it instantly!` }] } as any,
          selectMenu
        ],
        withResponse: true
      });

      const collector = m.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });
      if (collector) {
        collector.on("collect", async (int: any) => {
          if (int.user.id !== userId) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | Not your command.` }] }] });
          const favId = parseInt(int.values[0].replace("sl_play_fav_", ""));
          const toPlay = favorites.find(f => f.id === favId);
          if (toPlay) {
            let player = client.manager.get(interaction.guild.id);
            if (!player) {
              const { channel } = interaction.member.voice;
              if (!channel) return int.update({ components: [{ type: 17, components: [{ type: 10, content: `${rcross} | You must be in a voice channel!` }] }] });
              player = await client.manager.create({
                guild: interaction.guild.id, voiceChannel: channel.id, textChannel: interaction.channel.id, volume: 80, selfDeafen: true,
              });
            }
            if (player.state !== "CONNECTED") await player.connect();

            const rawTrack = new KazagumoTrack({
              encoded: "",
              pluginInfo: {},
              info: {
                title: toPlay.title, identifier: toPlay.identifier, author: toPlay.author, length: Number(toPlay.length),
                isStream: false, isSeekable: true, uri: toPlay.uri, sourceName: toPlay.source, position: 0
              }
            }, interaction.user);

            player.queue.add(rawTrack);
            if (!player.playing && !player.paused && player.queue.size === 1) await player.play();

            await int.update({ components: [{ type: 17, components: [{ type: 10, content: `${gtick} | Queued **${toPlay.title}** from your favorites!` }] }], flags: 32768 | 64 });
          }
          collector.stop();
        });
      }
      return;
    }

    // Subcommand: PLAY
    if (subcommand === "play") {
      const { channel } = interaction.member.voice;
      if (!channel) return sendSlashV2(`${rcross} | You must be in a voice channel!`);

      await sendSlashV2(`${gtick} | Processing your favorites library in the background...`);

      setTimeout(async () => {
        let player = client.manager.get(interaction.guild.id);
        if (!player) {
          player = await client.manager.create({
            guild: interaction.guild.id,
            voiceChannel: channel.id,
            textChannel: interaction.channel.id,
            selfDeafen: true,
            volume: 80,
          });
        }
        if (player.state !== "CONNECTED") await player.connect();

        let tracksToQueue = [...favorites];
        const batchLimit = Math.min(tracksToQueue.length, 500); 
        
        let loadedCount = 0;
        let startedPlaying = false;
        
        for (let i = 0; i < batchLimit; i++) {
          const song = tracksToQueue[i];
          
          const rawTrack = new KazagumoTrack({
            encoded: "",
            pluginInfo: {},
            info: {
              title: song.title,
              identifier: song.identifier,
              author: song.author,
              length: Number(song.length),
              isStream: false,
              isSeekable: true,
              uri: song.uri,
              sourceName: song.source,
              position: 0
            }
          }, interaction.user);

          player.queue.add(rawTrack);
          loadedCount++;
          
          if (!player.playing && !player.paused && !startedPlaying) {
            await player.play();
            startedPlaying = true;
          }
        }
      }, 0);
      return;
    }

    // DEFAULT VIEW (LIST)
    const tracksPerPage = 10;
    const pages = Math.ceil(favorites.length / tracksPerPage);
    let currentPage = 0;
    let showingSubcommands = false;

    const generateFavsContainer = (pageIndex: number) => {
      if (showingSubcommands) {
        return {
          type: 17,
          components: [
            { type: 10, content: `### ${client.emoji.info} Favorites Subcommands\n\n> **play:** Instantly queue all your favorites.\n> **stats:** View rich statistics about your library.\n> **search <name>:** Find and instantly play a specific song.\n> **remove <name/number>:** Remove a specific song from your favorites.\n> **clear:** Delete your entire favorites library.` }
          ]
        };
      }

      const start = pageIndex * tracksPerPage;
      const end = start + tracksPerPage;
      const tracks = favorites.slice(start, end);

      let text = `### ${favEmoji} Your Favorites Library\nUse \`/favorites play\` to queue them!\n\n`;

      tracks.forEach((track: any, index: number) => {
        const trackNum = start + index + 1;
        const title = track.title.length > 50 ? track.title.substring(0, 50) + "..." : track.title;
        text += `**${trackNum}.** [${title}](${track.uri}) \`[${convertTime(Number(track.length))}]\`\n`;
      });

      text += `\n-# Page ${pageIndex + 1} of ${pages} | Total: ${favorites.length} / 1000`;

      return {
        type: 17,
        components: [
          { type: 10, content: text }
        ]
      };
    };

    const generateButtons = (pageIndex: number) => {
      if (showingSubcommands) {
        return new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("fav_sl_back")
            .setLabel("Back to Library")
            .setEmoji(client.emoji.previous)
            .setStyle(ButtonStyle.Primary)
        );
      }

      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("fav_sl_prev")
          .setEmoji(client.emoji.previous)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === 0),
        new ButtonBuilder()
          .setCustomId("fav_sl_close")
          .setEmoji(client.emoji.stop)
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("fav_sl_next")
          .setEmoji(client.emoji.skip)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pageIndex === pages - 1),
        new ButtonBuilder()
          .setCustomId("fav_sl_subcmds")
          .setLabel("Subcommands")
          .setEmoji(client.emoji.info)
          .setStyle(ButtonStyle.Primary)
      );
    };

    const m = await interaction.update({
      components: [generateFavsContainer(currentPage) as any, generateButtons(currentPage)],
      withResponse: true
    });

    const collector = m.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000
    });

    if (!collector) return;

    collector.on("collect", async (btnInt: any) => {
      if (btnInt.user.id !== interaction.user.id) {
        return btnInt.update({
          components: [{ type: 17, components: [{ type: 10, content: `${rcross} | This is not your library!` }] }]
        });
      }

      

      if (btnInt.customId === "fav_sl_prev" && currentPage > 0) currentPage--;
      if (btnInt.customId === "fav_sl_next" && currentPage < pages - 1) currentPage++;
      if (btnInt.customId === "fav_sl_close") {
        collector.stop();
        return;
      }
      if (btnInt.customId === "fav_sl_subcmds") {
        showingSubcommands = true;
      }
      if (btnInt.customId === "fav_sl_back") {
        showingSubcommands = false;
      }

      await btnInt.editReply({
        components: [generateFavsContainer(currentPage) as any, generateButtons(currentPage)]
      });
    });
  }
};
