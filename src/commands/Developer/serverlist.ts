import { ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, EmbedBuilder } from "discord.js";

export default {
    name: "serverlist",
    category: "Developer",
    description: "Listing Of Servers with interactive sorting and filtering",
    aliases: ["slist", "svlist"],
    args: false,
    usage: "",
    permission: [],
    owner: true,
    execute: async (message: any, args: any[], client: any, prefix: string) => {
        // Fetch initial list of guilds
        const allGuilds = client.guilds.cache.map((guild: any) => ({
            id: guild.id,
            name: guild.name,
            memberCount: guild.memberCount,
        }));

        let currentSortFilter = "reset";
        let page = 0;

        const getFilteredAndSortedGuilds = () => {
            let guilds = [...allGuilds];

            // Apply filters
            if (currentSortFilter === "filter_large") {
                guilds = guilds.filter(g => g.memberCount > 100);
            } else if (currentSortFilter === "filter_small") {
                guilds = guilds.filter(g => g.memberCount < 10);
            }

            // Apply sorting
            if (currentSortFilter === "sort_members_desc") {
                guilds.sort((a, b) => b.memberCount - a.memberCount);
            } else if (currentSortFilter === "sort_members_asc") {
                guilds.sort((a, b) => a.memberCount - b.memberCount);
            } else if (currentSortFilter === "sort_name_asc") {
                guilds.sort((a, b) => a.name.localeCompare(b.name));
            } else if (currentSortFilter === "sort_name_desc") {
                guilds.sort((a, b) => b.name.localeCompare(a.name));
            }

            return guilds;
        };

        const generatePages = (guildsList: typeof allGuilds) => {
            if (guildsList.length === 0) {
                return ["*No servers match the active filter.*"];
            }

            const formatted = guildsList.map((guild, index) => {
                return `**${index + 1}. ${guild.name}**\n\`ID: ${guild.id}\` • \`${guild.memberCount.toLocaleString()} members\``;
            });

            const chunks: string[][] = [];
            for (let i = 0; i < formatted.length; i += 10) {
                chunks.push(formatted.slice(i, i + 10));
            }

            return chunks.map(chunk => chunk.join("\n\n"));
        };

        const getSortFilterLabel = (val: string) => {
            switch(val) {
                case "sort_members_desc": return "Sort: Members (High ➔ Low)";
                case "sort_members_asc": return "Sort: Members (Low ➔ High)";
                case "sort_name_asc": return "Sort: Name (A ➔ Z)";
                case "sort_name_desc": return "Sort: Name (Z ➔ A)";
                case "filter_large": return "Filter: Large (>100 members)";
                case "filter_small": return "Filter: Small (<10 members)";
                default: return "None (Default)";
            }
        };

        let guildsList = getFilteredAndSortedGuilds();
        let pages = generatePages(guildsList);

        const getEmbed = () => {
            return new EmbedBuilder()
                .setColor(client.embedColor || "#030303")
                .setTitle(`🌐 ${client.user.username} Server List`)
                .setDescription(pages[page])
                .setFooter({
                    text: `Page ${page + 1}/${pages.length} • Total Servers: ${guildsList.length} • Active: ${getSortFilterLabel(currentSortFilter)}`,
                    iconURL: message.author.displayAvatarURL({ dynamic: true }),
                })
                .setTimestamp();
        };

        const getComponents = () => {
            const selectOptions = [
                {
                    label: "Sort: Members (High ➔ Low)",
                    value: "sort_members_desc",
                    description: "Sort servers by member count descending",
                    emoji: "📊",
                    default: currentSortFilter === "sort_members_desc"
                },
                {
                    label: "Sort: Members (Low ➔ High)",
                    value: "sort_members_asc",
                    description: "Sort servers by member count ascending",
                    emoji: "📉",
                    default: currentSortFilter === "sort_members_asc"
                },
                {
                    label: "Sort: Name (A ➔ Z)",
                    value: "sort_name_asc",
                    description: "Sort servers alphabetically",
                    emoji: "🔤",
                    default: currentSortFilter === "sort_name_asc"
                },
                {
                    label: "Sort: Name (Z ➔ A)",
                    value: "sort_name_desc",
                    description: "Sort servers in reverse alphabetical order",
                    emoji: "🔤",
                    default: currentSortFilter === "sort_name_desc"
                },
                {
                    label: "Filter: Large (>100 Members)",
                    value: "filter_large",
                    description: "Only show servers with >100 members",
                    emoji: "👥",
                    default: currentSortFilter === "filter_large"
                },
                {
                    label: "Filter: Small (<10 Members)",
                    value: "filter_small",
                    description: "Only show servers with <10 members",
                    emoji: "👤",
                    default: currentSortFilter === "filter_small"
                },
                {
                    label: "Reset Filters & Sorting",
                    value: "reset",
                    description: "Restore default server list view",
                    emoji: "🔄",
                    default: currentSortFilter === "reset"
                }
            ];

            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId("server_list_select")
                .setPlaceholder("Select sorting/filtering option...")
                .addOptions(selectOptions);

            const selectRow = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

            const isPaginationDisabled = pages.length <= 1;

            const butPrev = new ButtonBuilder()
                .setCustomId("server_list_previous")
                .setEmoji("⏮️")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(isPaginationDisabled);

            const butStop = new ButtonBuilder()
                .setCustomId("server_list_stop")
                .setEmoji("⏹️")
                .setStyle(ButtonStyle.Danger);

            const butNext = new ButtonBuilder()
                .setCustomId("server_list_next")
                .setEmoji("⏭️")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(isPaginationDisabled);

            const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents([butPrev, butStop, butNext]);

            return [selectRow, buttonRow];
        };

        const getDisabledComponents = () => {
            const selectOptions = [
                {
                    label: "Sort: Members (High ➔ Low)",
                    value: "sort_members_desc",
                    description: "Sort servers by member count descending",
                    emoji: "📊",
                },
                {
                    label: "Sort: Members (Low ➔ High)",
                    value: "sort_members_asc",
                    description: "Sort servers by member count ascending",
                    emoji: "📉",
                },
                {
                    label: "Sort: Name (A ➔ Z)",
                    value: "sort_name_asc",
                    description: "Sort servers alphabetically",
                    emoji: "🔤",
                },
                {
                    label: "Sort: Name (Z ➔ A)",
                    value: "sort_name_desc",
                    description: "Sort servers in reverse alphabetical order",
                    emoji: "🔤",
                },
                {
                    label: "Filter: Large (>100 Members)",
                    value: "filter_large",
                    description: "Only show servers with >100 members",
                    emoji: "👥",
                },
                {
                    label: "Filter: Small (<10 Members)",
                    value: "filter_small",
                    description: "Only show servers with <10 members",
                    emoji: "👤",
                },
                {
                    label: "Reset Filters & Sorting",
                    value: "reset",
                    description: "Restore default server list view",
                    emoji: "🔄",
                }
            ];

            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId("server_list_select_disabled")
                .setPlaceholder("Menu expired")
                .setDisabled(true)
                .addOptions(selectOptions);

            const selectRow = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

            const butPrev = new ButtonBuilder()
                .setCustomId("disabled_prev")
                .setEmoji("⏮️")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(true);

            const butStop = new ButtonBuilder()
                .setCustomId("disabled_stop")
                .setEmoji("⏹️")
                .setStyle(ButtonStyle.Danger)
                .setDisabled(true);

            const butNext = new ButtonBuilder()
                .setCustomId("disabled_next")
                .setEmoji("⏭️")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(true);

            const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents([butPrev, butStop, butNext]);

            return [selectRow, buttonRow];
        };

        const msg = await message.channel.send({
            embeds: [getEmbed()],
            components: getComponents(),
        });

        const collector = message.channel.createMessageComponentCollector({
            filter: (b: any) => {
                if (b.user.id === message.author.id) return true;
                else {
                    b.reply({
                        flags: 64,
                        content: `Only **${message.author.tag}** can use these controls. Run the command yourself to manage your server list.`,
                    });
                    return false;
                }
            },
            time: 60000 * 5,
            idle: 60000 * 2
        });

        collector.on("collect", async (interaction: any) => {
            await interaction.deferUpdate().catch(() => {});

            if (interaction.isStringSelectMenu()) {
                currentSortFilter = interaction.values[0];
                guildsList = getFilteredAndSortedGuilds();
                pages = generatePages(guildsList);
                page = 0; // reset to first page when filter changes
            } else if (interaction.isButton()) {
                if (interaction.customId === "server_list_next") {
                    page = page + 1 < pages.length ? ++page : 0;
                } else if (interaction.customId === "server_list_previous") {
                    page = page > 0 ? --page : pages.length - 1;
                } else if (interaction.customId === "server_list_stop") {
                    collector.stop();
                    return;
                }
            }

            await msg.edit({
                embeds: [getEmbed()],
                components: getComponents(),
            }).catch(() => {});
        });

        collector.on("end", async () => {
            await msg.edit({
                components: getDisabledComponents(),
            }).catch(() => {});
        });
    },
    run: async (client: any, interaction: any) => {
        
        const ownerIds = client.owner || client.config?.ownerID || process.env.OWNER_IDS?.split(",") || [];
        if (!ownerIds.includes(interaction.user.id)) return;
        
        const allGuilds = client.guilds.cache.map((guild: any) => ({
            id: guild.id,
            name: guild.name,
            memberCount: guild.memberCount,
        })).sort((a: any, b: any) => b.memberCount - a.memberCount);

        const chunks: string[][] = [];
        const formatted = allGuilds.map((g: any, i: number) => `**${i + 1}. ${g.name}**\n\`ID: ${g.id}\` • \`${g.memberCount.toLocaleString()} members\``);
        for (let i = 0; i < formatted.length; i += 10) chunks.push(formatted.slice(i, i + 10));
        const pages = chunks.map(chunk => chunk.join("\n\n"));
        
        if (pages.length === 0) return interaction.reply("No servers found.");
        
        const getEmbed = (page: number) => new EmbedBuilder()
            .setColor(client.embedColor || "#030303")
            .setTitle(`🌐 ${client.user.username} Server List`)
            .setDescription(pages[page])
            .setFooter({ text: `Page ${page + 1}/${pages.length} • Total Servers: ${allGuilds.length}`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
            .setTimestamp();
            
        return interaction.update({ embeds: [getEmbed(0)] });
    }
};


