import { ActionRowBuilder, ApplicationCommandOptionType, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ComponentType } from "discord.js";
import { prisma } from "../../db";

export default {
    name: "badges",
    category: "Developer",
    aliases: ["badge", "setbadge"],
    description: "Manage a user's profile badges.",
    args: true,
    usage: "<@user>",
    userPerms: [],
    owner: true,
    
    execute: async (message: any, args: any[], client: any, prefix: string) => {
        // Fallback to simple message reply without V2 Components since Discord rejects them here
        message.reply(`Please use the slash command \`/badges\` to securely manage user badges using the V2 Menu UI.`);
    },

    options: [
        {
            name: "user",
            description: "The user to manage badges for.",
            type: ApplicationCommandOptionType.User,
            required: true
        }
    ],

    run: async (client: any, interaction: any) => {
        // Owner only check for Slash Commands is typically handled in interactionCreate.ts or explicitly here
        if (!client.owner.includes(interaction.user.id)) {
            return interaction.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Only bot owners can manage badges.` }] }], flags: 32768 | 64 });
        }

        const user = interaction.options.getUser("user");
        if (user.bot) {
            return interaction.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Bots cannot have badges.` }] }], flags: 32768 | 64 });
        }

        let dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        if (!dbUser) {
            dbUser = await prisma.user.create({ data: { id: user.id } });
        }

        const availableBadges = [
            { id: "developer", label: "Developer", emoji: "💻", description: "Official Lemonify Developer" },
            { id: "dev_queen", label: "Dev Queen", emoji: "👑", description: "Lead Developer" },
            { id: "co_dev", label: "Co Dev", emoji: "🛠️", description: "Co-Developer" },
            { id: "admin", label: "Admin", emoji: "🛡️", description: "Lemonify Administrator" },
            { id: "mod", label: "Mod", emoji: "⚔️", description: "Lemonify Moderator" },
            { id: "helper", label: "Helper", emoji: "🤝", description: "Support Helper" },
            { id: "support_team", label: "Support Team", emoji: "🎫", description: "Official Support Team" },
            { id: "bug_hunter", label: "Bug Hunter", emoji: "🐛", description: "Reported significant bugs" },
            { id: "sponsor", label: "Sponsor", emoji: "💎", description: "Project Sponsor" },
            { id: "vip", label: "VIP", emoji: "🌟", description: "Very Important Person" },
            { id: "partner", label: "Partner", emoji: "🤝", description: "Official Partner" },
            { id: "supporter", label: "Supporter", emoji: "❤️", description: "Project Supporter" },
            { id: "streak_master", label: "Streak Master", emoji: "🔥", description: "Maintained a massive streak" },
            { id: "music_lover", label: "Music Lover", emoji: "🎧", description: "Top 1% listener" }
        ];

        const userBadges = dbUser.badges || [];

        const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId("select_badge_manage_slash")
                .setPlaceholder("Select badges to add or remove...")
                .setMinValues(0)
                .setMaxValues(availableBadges.length)
                .addOptions(
                    availableBadges.map(b => 
                        new StringSelectMenuOptionBuilder()
                            .setLabel(b.label)
                            .setValue(b.id)
                            .setDescription(b.description)
                            .setEmoji(b.emoji)
                            .setDefault(userBadges.includes(b.id))
                    )
                )
        );

        // We use reply instantly to render the menu.
        const m = await interaction.reply({
            components: [
                { type: 17, components: [{ type: 10, content: `### 🏅 Badge Management\nSelect the badges you wish to grant to **${user.username}**:` }] } as any,
                selectMenu
            ],
            flags: 32768 | 64, // Ephemeral for owner safety
            withResponse: true
         });

        const collector = m.resource?.message?.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });
        if (collector) {
            collector.on("collect", async (int: any) => {
                if (int.user.id !== interaction.user.id) {
                    return int.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | You are not authorized.` }] }], flags: 32768 | 64 });
                }

                const selectedBadges = int.values;
                await prisma.user.update({
                    where: { id: user.id },
                    data: { badges: selectedBadges }
                });

                if (client.webhookLogger) {
                    const added = selectedBadges.filter((b: string) => !userBadges.includes(b));
                    const removed = userBadges.filter((b: string) => !selectedBadges.includes(b));
                    
                    if (added.length > 0 || removed.length > 0) {
                        client.webhookLogger.sendModerationLog("User Badges Modified", `Developer modified badges for a user.`, "orange", [
                            { name: "User", value: `${user.tag} (${user.id})`, inline: false },
                            { name: "Added", value: added.length > 0 ? added.map((b: string) => `\`${b}\``).join(", ") : "None", inline: true },
                            { name: "Removed", value: removed.length > 0 ? removed.map((b: string) => `\`${b}\``).join(", ") : "None", inline: true },
                            { name: "Modified By", value: `${interaction.user.tag} (${interaction.user.id})`, inline: false }
                        ]);
                    }
                }

                await int.update({
                    components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.greentick} | Successfully updated badges for **${user.username}**! They now have **${selectedBadges.length}** active badges.` }] }],
                    flags: 64
                });
                collector.stop();
            });
        }
    }
};
