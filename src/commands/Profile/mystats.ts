import { ApplicationCommandOptionType } from "discord.js";
import { prisma } from "../../db";
import { convertTime } from "../../utils/convert";

export default {
    name: "mystats",
    cooldown: { user: 5, guild: 0 },
    category: "Profile",
    aliases: ["stats", "musicstats", "ms"],
    description: "View your personal deep music analytics.",
    args: false,
    usage: "[@user]",
    userPerms: [],
    owner: false,

    execute: async (message: any, args: any[], client: any, prefix: string) => {
        const user = message.mentions.users.first() || client.users.cache.get(args[0]) || message.author;
        if (user.bot) return message.reply(`${client.emoji.redcross} | Bots don't have music stats. Please use the slash command \`/mystats\` for the V2 UI.`);

        const m = await message.reply(`${client.emoji.loading} | Please use the slash command \`/mystats\` to view your V2 Music Analytics!`);

        let dbUser;
        try {
            dbUser = await prisma.user.findUnique({ where: { id: user.id } });
            if (!dbUser) dbUser = await prisma.user.create({ data: { id: user.id } });
        } catch (e) {
            console.error("[mystats] DB Error:", e);
            return message.reply(`${client.emoji.redcross} | Failed to fetch your stats. The database might be offline or busy.`);
        }

        let topSongRaw: any[] = [];
        let topArtistRaw: any[] = [];
        let globalRankStr = "Unranked";

        try {
            if (Number(dbUser.playtime) > 0) {
                const globalRank = await prisma.user.count({ where: { playtime: { gt: dbUser.playtime } } }) + 1;
                globalRankStr = `#${globalRank}`;
            }

            // @ts-ignore
            topSongRaw = await prisma.userHistory.groupBy({
                by: ['trackName', 'author'],
                where: { userId: user.id },
                _count: { trackName: true },
                orderBy: { _count: { trackName: 'desc' } },
                take: 1
            } as any);

            // @ts-ignore
            topArtistRaw = await prisma.userHistory.groupBy({
                by: ['author'],
                where: { userId: user.id },
                _count: { author: true },
                orderBy: { _count: { author: 'desc' } },
                take: 1
            } as any);
        } catch (e) {
            console.error("[mystats] DB GroupBy Error:", e);
        }

        const topSong = topSongRaw.length > 0 ? `**${topSongRaw[0].trackName}** (${topSongRaw[0]._count.trackName} plays)` : "Not enough data";
        const topArtist = topArtistRaw.length > 0 && topArtistRaw[0].author ? `**${topArtistRaw[0].author}** (${topArtistRaw[0]._count.author} plays)` : "Not enough data";

        const totalHours = (Number(dbUser.playtime) / (1000 * 60 * 60)).toFixed(1);
        const joinedDate = user.createdAt.toLocaleDateString();

        const content = `### 📊 Deep Music Analytics: ${user.username}
        
${client.emoji.playlist} **Lifetime Overview**
- **Total Playtime:** \`${convertTime(Number(dbUser.playtime))} (${totalHours} Hours)\`
- **Songs Streamed:** \`${dbUser.songsPlayed.toLocaleString()}\`
- **Commands Used:** \`${dbUser.commandsUsed.toLocaleString()}\`
- **Global Rank:** \`${globalRankStr}\`

🔥 **Favorites & Activity**
- **Most Played Song:** ${topSong}
- **Most Played Artist:** ${topArtist}
- **Listening Streak:** \`${dbUser.listeningStreak} Days\`

-# Account created on ${joinedDate} | Powered by Lemonify`;

        // Prefix commands cannot support V2 UI Containers
        await m.edit(`Please use the slash command \`/mystats\` to view your analytics in the new V2 UI!`);
    },

    options: [
        {
            name: "user",
            description: "The user to view stats for.",
            type: ApplicationCommandOptionType.User,
            required: false
        }
    ],

    run: async (client: any, interaction: any) => {
         // Ephemeral by default since it's personal

        const user = interaction.options.getUser("user") || interaction.user;
        if (user.bot) {
            return interaction.reply({ 
                components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Bots don't have music stats.` }] }],
                flags: 32768 
            });
        }

        let dbUser;
        try {
            dbUser = await prisma.user.findUnique({ where: { id: user.id } });
            if (!dbUser) dbUser = await prisma.user.create({ data: { id: user.id } });
        } catch (e) {
            console.error("[mystats] DB Error:", e);
            return interaction.reply({ 
                components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Failed to fetch your stats. The database might be offline or busy.` }] }],
                flags: 32768 
            });
        }

        let topSongRaw: any[] = [];
        let topArtistRaw: any[] = [];
        let globalRankStr = "Unranked";

        try {
            if (Number(dbUser.playtime) > 0) {
                const globalRank = await prisma.user.count({ where: { playtime: { gt: dbUser.playtime } } }) + 1;
                globalRankStr = `#${globalRank}`;
            }

            // @ts-ignore
            topSongRaw = await prisma.userHistory.groupBy({
                by: ['trackName', 'author'],
                where: { userId: user.id },
                _count: { trackName: true },
                orderBy: { _count: { trackName: 'desc' } },
                take: 1
            } as any);

            // @ts-ignore
            topArtistRaw = await prisma.userHistory.groupBy({
                by: ['author'],
                where: { userId: user.id, author: { not: null, notIn: ['Unknown', ''] } },
                _count: { author: true },
                orderBy: { _count: { author: 'desc' } },
                take: 1
            } as any);
        } catch (e) {
            console.error("[mystats] DB GroupBy Error:", e);
        }

        const topSong = topSongRaw.length > 0 ? `**${topSongRaw[0].trackName}** (${topSongRaw[0]._count.trackName} plays)` : "Not enough data";
        const topArtist = topArtistRaw.length > 0 && topArtistRaw[0].author ? `**${topArtistRaw[0].author}** (${topArtistRaw[0]._count.author} plays)` : "Not enough data";

        const totalHours = (Number(dbUser.playtime) / (1000 * 60 * 60)).toFixed(1);
        const joinedDate = user.createdAt.toLocaleDateString();

        const content = `### 📊 Deep Music Analytics: ${user.username}
        
${client.emoji.playlist} **Lifetime Overview**
- **Total Playtime:** \`${convertTime(Number(dbUser.playtime))} (${totalHours} Hours)\`
- **Songs Streamed:** \`${dbUser.songsPlayed.toLocaleString()}\`
- **Commands Used:** \`${dbUser.commandsUsed.toLocaleString()}\`
- **Global Rank:** \`${globalRankStr}\`

🔥 **Favorites & Activity**
- **Most Played Song:** ${topSong}
- **Most Played Artist:** ${topArtist}
- **Listening Streak:** \`${dbUser.listeningStreak} Days\`

-# Account created on ${joinedDate} | Powered by Lemonify`;

        await interaction.reply({
            components: [{
                type: 17,
                components: [
                    { type: 10, content }
                ]
            }],
            flags: 32768
        });
    }
};
