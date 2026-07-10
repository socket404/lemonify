import { ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, ApplicationCommandOptionType, EmbedBuilder } from "discord.js";
import moment from "moment";

export default {
    name: "leaveserver",
    category: "Developer",
    aliases: ["lv", "leaveguild"],
    description: "Leave a server by ID or name with confirmation and optional reason",
    args: true,
    usage: "<guild id/name> [optional reason]",
    permission: [],
    owner: true,
    execute: async (message: any, args: any[], client: any, prefix: string) => {
        // 1. Owner Validation check
        const ownerIds = client.owner || client.config?.ownerID || process.env.OWNER_IDS?.split(",") || [];
        if (!ownerIds.includes(message.author.id)) return;

        if (!args.length) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor("#ED4245")
                        .setDescription(`❌ Please specify a server ID or name to leave.\nUsage: \`${prefix}leaveserver <guild id/name> [optional reason]\``)
                ]
            });
        }

        // 2. Parse search target and reason
        let searchString = args.join(" ");
        let reason = "";
        let matchingGuilds = client.guilds.cache.filter((g: any) =>
            g.id === searchString || g.name.toLowerCase().includes(searchString.toLowerCase())
        );

        if (matchingGuilds.size === 0 && args.length > 1) {
            const firstArg = args[0];
            const potentialReason = args.slice(1).join(" ");
            const firstArgMatches = client.guilds.cache.filter((g: any) =>
                g.id === firstArg || g.name.toLowerCase().includes(firstArg.toLowerCase())
            );

            if (firstArgMatches.size > 0) {
                matchingGuilds = firstArgMatches;
                reason = potentialReason;
            }
        }

        if (matchingGuilds.size === 0) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor("#ED4245")
                        .setDescription(`❌ No guilds found matching \`${searchString}\`.`)
                ]
            });
        }

        let selectedGuild: any = null;

        // 3. Handle multiple matches (show select menu dropdown)
        if (matchingGuilds.size > 1) {
            const options = matchingGuilds.map((g: any) => ({
                label: g.name.length > 100 ? `${g.name.slice(0, 97)}...` : g.name,
                value: g.id,
                description: `ID: ${g.id} | Members: ${g.memberCount}`,
            })).slice(0, 25); // Discord select menu allows max 25 options

            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId("select_guild_leave")
                .setPlaceholder("Choose the server to leave...")
                .addOptions(options);

            const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);
            const listEmbed = new EmbedBuilder()
                .setColor(client.embedColor || "#030303")
                .setTitle(`🔍 Multiple Servers Found`)
                .setDescription(`Multiple servers matched your query \`${searchString}\`. Please select one from the dropdown menu below to proceed.`)
                .setTimestamp();

            const selectMsg = await message.reply({
                embeds: [listEmbed],
                components: [row]
            });

            const selectCollector = selectMsg.createMessageComponentCollector({
                filter: (i: any) => i.user.id === message.author.id,
                time: 30000,
                max: 1
            });

            const selectedValue = await new Promise<string | null>((resolvePromise) => {
                selectCollector.on("collect", async (interaction: any) => {
                    await interaction.deferUpdate().catch(() => {});
                    resolvePromise(interaction.values[0]);
                });

                selectCollector.on("end", (collected) => {
                    if (collected.size === 0) {
                        resolvePromise(null);
                    }
                });
            });

            // Clean up selection message
            await selectMsg.delete().catch(() => {});

            if (!selectedValue) {
                return message.update({
                    embeds: [
                        new EmbedBuilder()
                            .setColor("#ED4245")
                            .setDescription(`⏱️ Server selection timed out.`)
                    ]
                });
            }

            selectedGuild = client.guilds.cache.get(selectedValue);
        } else {
            selectedGuild = matchingGuilds.first();
        }

        if (!selectedGuild) return;

        // 4. Confirmation step
        const own = await selectedGuild.fetchOwner().catch(() => null);
        const ownerTag = own ? own.user.tag : "Unknown Owner";
        const ownerId = own ? own.id : selectedGuild.ownerId;

        const confirmEmbed = new EmbedBuilder()
            .setColor("#E6A23C")
            .setTitle(`⚠️ Leave Server Confirmation`)
            .setDescription(`Are you sure you want to leave the following server? Click the confirm button within 30 seconds to proceed.`)
            .addFields([
                { name: "Server Name", value: `\`${selectedGuild.name}\``, inline: true },
                { name: "Server ID", value: `\`${selectedGuild.id}\``, inline: true },
                { name: "Owner", value: `\`${ownerTag}\` (${ownerId})` },
                { name: "Members", value: `\`${selectedGuild.memberCount.toLocaleString()}\` Members`, inline: true },
                { name: "Created At", value: `\`${moment.utc(selectedGuild.createdAt).format('DD/MMM/YYYY')}\``, inline: true },
                { name: "Leave Reason", value: `\`${reason || "No reason specified"}\`` }
            ])
            .setThumbnail(selectedGuild.iconURL({ size: 1024 }) || null)
            .setTimestamp();

        const btnConfirm = new ButtonBuilder()
            .setCustomId("confirm_leave")
            .setLabel("Confirm Leave")
            .setStyle(ButtonStyle.Danger);

        const btnCancel = new ButtonBuilder()
            .setCustomId("cancel_leave")
            .setLabel("Cancel")
            .setStyle(ButtonStyle.Secondary);

        const confirmRow = new ActionRowBuilder<ButtonBuilder>().addComponents([btnConfirm, btnCancel]);

        const confirmMsg = await message.update({
            embeds: [confirmEmbed],
            components: [confirmRow]
        });

        const btnCollector = confirmMsg.createMessageComponentCollector({
            filter: (i: any) => i.user.id === message.author.id,
            time: 30000,
            max: 1
        });

        btnCollector.on("collect", async (interaction: any) => {
            await interaction.deferUpdate().catch(() => {});

            if (interaction.customId === "confirm_leave") {
                // Attach the reason and operator for the guildDelete event webhook client to log
                client.forcedLeaveReason = {
                    guildId: selectedGuild.id,
                    operator: message.author.tag,
                    reason: reason || "No reason specified"
                };

                try {
                    await selectedGuild.leave();

                    if (client.webhookLogger) {
                        client.webhookLogger.sendModerationLog("Forced Server Leave", `Developer manually forced the bot to leave a server.`, "red", [
                            { name: "Server", value: `${selectedGuild.name} (${selectedGuild.id})`, inline: false },
                            { name: "Reason", value: reason || "No reason specified", inline: false },
                            { name: "Forced By", value: `${message.author.tag} (${message.author.id})`, inline: false }
                        ]);
                    }

                    await confirmMsg.edit({
                        embeds: [
                            new EmbedBuilder()
                                .setColor("#57F287")
                                .setDescription(`✅ Successfully left **${selectedGuild.name}** (\`${selectedGuild.id}\`).`)
                        ],
                        components: []
                    });
                } catch (err: any) {
                    client.forcedLeaveReason = null; // Reset on failure
                    await confirmMsg.edit({
                        embeds: [
                            new EmbedBuilder()
                                .setColor("#ED4245")
                                .setDescription(`❌ Failed to leave guild: ${err.message || err}`)
                        ],
                        components: []
                    });
                }
            } else {
                await confirmMsg.edit({
                    embeds: [
                        new EmbedBuilder()
                            .setColor("#ED4245")
                            .setDescription(`❌ Action cancelled. Resumed status in **${selectedGuild.name}**.`)
                    ],
                    components: []
                });
            }
        });

        btnCollector.on("end", async (collected) => {
            if (collected.size === 0) {
                await confirmMsg.edit({
                    embeds: [
                        new EmbedBuilder()
                            .setColor("#ED4245")
                            .setDescription(`⏱️ Leave server confirmation for **${selectedGuild.name}** timed out.`)
                    ],
                    components: []
                }).catch(() => {});
            }
        });
    },
    options: [
        {
            name: "guild",
            description: "Guild ID or Name to leave",
            type: ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "reason",
            description: "Optional reason for leaving",
            type: ApplicationCommandOptionType.String,
            required: false
        }
    ],
    async run(client: any, interaction: any) {
        const guildInput = interaction.options.getString("guild");
        const reason = interaction.options.getString("reason") || "No reason specified";
        
        let matchingGuilds = client.guilds.cache.filter((g: any) =>
            g.id === guildInput || g.name.toLowerCase().includes(guildInput.toLowerCase())
        );

        if (matchingGuilds.size === 0) {
            return interaction.update({
                embeds: [new EmbedBuilder().setColor("#ED4245").setDescription(`❌ No guilds found matching \`${guildInput}\`.`)],
                ephemeral: true
            });
        }

        const selectedGuild = matchingGuilds.first();
        client.forcedLeaveReason = { guildId: selectedGuild.id, operator: interaction.user.tag, reason };

        try {
            await selectedGuild.leave();

            if (client.webhookLogger) {
                client.webhookLogger.sendModerationLog("Forced Server Leave", `Developer manually forced the bot to leave a server via Slash Command.`, "red", [
                    { name: "Server", value: `${selectedGuild.name} (${selectedGuild.id})`, inline: false },
                    { name: "Reason", value: reason || "No reason specified", inline: false },
                    { name: "Forced By", value: `${interaction.user.tag} (${interaction.user.id})`, inline: false }
                ]);
            }

            interaction.update({
                embeds: [new EmbedBuilder().setColor("#57F287").setDescription(`✅ Successfully left **${selectedGuild.name}**.`)],
                ephemeral: true
            });
        } catch (err: any) {
            client.forcedLeaveReason = null;
            interaction.update({
                embeds: [new EmbedBuilder().setColor("#ED4245").setDescription(`❌ Failed to leave: ${err.message}`)],
                ephemeral: true
            });
        }
    }
};
