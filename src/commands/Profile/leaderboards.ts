import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from "discord.js";
import { prisma } from "../../db";
import { convertTime } from "../../utils/convert";

export default {
    name: "leaderboards",
    cooldown: { user: 5, guild: 0 },
    category: "Profile",
    aliases: ["lb", "top"],
    description: "View the top listeners globally or in this server.",
    args: false,
    usage: "",
    userPerms: [],
    owner: false,

    execute: async (message: any, args: any[], client: any, prefix: string) => {
        // Fallback to simple message reply without V2 Components since Discord rejects them here
        message.reply(`Please use the slash command \`/leaderboards\` to view the interactive V2 UI.`);
    },

    run: async (client: any, interaction: any) => {
         // Public command

        let guildMemberIds: string[] = [];
        try {
            const guildMembers = await interaction.guild.members.fetch({ time: 5000 });
            guildMemberIds = guildMembers.map((m: any) => m.id);
        } catch (e) {
            // Fallback to cache if Gateway Intents are missing or Discord times out
            guildMemberIds = interaction.guild.members.cache.map((m: any) => m.id);
        }

        const generateLeaderboardData = async (type: "global" | "local") => {
            let topUsers;

            if (type === "global") {
                topUsers = await prisma.user.findMany({
                    where: { playtime: { gt: 0 } },
                    orderBy: { playtime: 'desc' },
                    take: 50 // Fetch more to ensure we get 10 real users after bot filtering
                });
            } else {
                topUsers = await prisma.user.findMany({
                    where: { id: { in: guildMemberIds }, playtime: { gt: 0 } },
                    orderBy: { playtime: 'desc' },
                    take: 50
                });
            }

            if (topUsers.length === 0) {
                return `### 🏆 ${type === "global" ? "🌍 Global" : "🏠 Local"} Leaderboard\nNo data found yet. Start listening to some music!`;
            }

            let content = `### 🏆 ${type === "global" ? "🌍 Global" : "🏠 Local"} Leaderboard\nTop 10 listeners ranked by total playtime:\n\n`;
            
            let rank = 1;
            for (let i = 0; i < topUsers.length; i++) {
                if (rank > 10) break;

                const u = topUsers[i];
                let discordUser = client.users.cache.get(u.id);
                if (!discordUser) {
                    try {
                        discordUser = await client.users.fetch(u.id);
                    } catch (e) {
                        discordUser = { username: "Unknown User", bot: false };
                    }
                }

                if (discordUser.bot) continue; // Rigorously filter out any bots

                const totalHours = (Number(u.playtime) / (1000 * 60 * 60)).toFixed(1);
                
                let rankMedal = `\`#${rank}\``;
                if (rank === 1) rankMedal = "🥇";
                if (rank === 2) rankMedal = "🥈";
                if (rank === 3) rankMedal = "🥉";

                content += `${rankMedal} **${discordUser.username}**\n${client.emoji.playlist} \`${convertTime(Number(u.playtime))} (${totalHours} Hrs)\` • 🎵 \`${u.songsPlayed} Songs\`\n\n`;
                rank++;
            }

            if (rank === 1) {
                return `### 🏆 ${type === "global" ? "🌍 Global" : "🏠 Local"} Leaderboard\nNo human listeners found yet. Start listening to some music!`;
            }

            return content + `-# Powered by Lemonify Analytics`;
        };

        const generateButtons = (currentType: "global" | "local") => {
            return new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder()
                    .setCustomId("lb_global")
                    .setLabel("Global Top 10")
                    .setEmoji("🌍")
                    .setStyle(currentType === "global" ? ButtonStyle.Success : ButtonStyle.Secondary)
                    .setDisabled(currentType === "global"),
                new ButtonBuilder()
                    .setCustomId("lb_local")
                    .setLabel("Server Top 10")
                    .setEmoji("🏠")
                    .setStyle(currentType === "local" ? ButtonStyle.Success : ButtonStyle.Secondary)
                    .setDisabled(currentType === "local")
            );
        };

        const initialContent = await generateLeaderboardData("global");
        
        // Send initial V2 container using interaction.reply to comply with Discord API
        const m = await interaction.reply({
            components: [
                { type: 17, components: [{ type: 10, content: initialContent }] } as any,
                generateButtons("global").toJSON()
            ],
            flags: 32768
        });

        const collector = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120000 });

        collector.on("collect", async (int: any) => {
            const type = int.customId === "lb_global" ? "global" : "local";
            const newContent = await generateLeaderboardData(type);
            
            await int.update({
                components: [
                    { type: 17, components: [{ type: 10, content: newContent }] },
                    generateButtons(type).toJSON()
                ],
                flags: 32768
            });
        });

        collector.on("end", async () => {
            await interaction.update({
                components: [
                    { type: 17, components: [{ type: 10, content: await generateLeaderboardData("global") }] }
                ]
            }).catch(() => {});
        });
    }
};
