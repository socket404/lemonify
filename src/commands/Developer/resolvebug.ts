import { ActionRowBuilder, ApplicationCommandOptionType, ComponentType, ModalBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle, WebhookClient } from "discord.js";
import { prisma } from "../../db";
import { Webhooks } from "../../config";
import { logError } from "../../utils/errorLogger";
import { getBugEmbed } from "../../utils/bugHelper";

export default {
    name: "resolvebug",
    category: "Developer",
    aliases: ["rb", "bugresolve", "managebug"],
    description: "Manage and resolve open bug reports.",
    args: false,
    usage: "",
    userPerms: [],
    owner: true,

    execute: async (message: any, args: any[], client: any, prefix: string) => {
        message.reply(`Please use the slash command \`/resolvebug\` to securely manage bug reports via the V2 Menu UI.`);
    },

    run: async (client: any, interaction: any) => {
        

        if (!client.owner.includes(interaction.user.id)) {
            return interaction.reply({
                components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Only bot developers can manage bugs.` }] }],
                flags: 32768
            });
        }

        const openBugs = await prisma.bugReport.findMany({
            where: { status: "OPEN" },
            orderBy: { createdAt: 'asc' },
            take: 25
        });

        if (openBugs.length === 0) {
            return interaction.reply({
                components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.greentick} | There are no open bug reports! The queue is clean.` }] }],
                flags: 32768
            });
        }

        const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId("select_resolve_bug")
                .setPlaceholder("Select a bug to resolve...")
                .addOptions(
                    openBugs.map(bug => 
                        new StringSelectMenuOptionBuilder()
                            .setLabel(`${bug.bugId} (Reported by ${bug.userTag})`)
                            .setValue(bug.id.toString())
                            .setDescription(bug.description.length > 90 ? bug.description.substring(0, 87) + "..." : bug.description)
                            .setEmoji("🐛")
                    )
                )
        );

        const m = await interaction.reply({
            components: [
                { type: 17, components: [{ type: 10, content: `### 🛠️ Developer Bug Management\nSelect an open bug report to resolve and grant rewards:` }] } as any,
                selectMenu.toJSON()
            ],
            flags: 32768
        });

        const collector = m.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 300000 });
        if (!collector) return;

        collector.on("collect", async (int: any) => {
            if (int.user.id !== interaction.user.id) {
                return int.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Unauthorized.` }] }], flags: 32768 | 64 });
            }

            const selectedBugId = parseInt(int.values[0]);
            const targetBug = openBugs.find(b => b.id === selectedBugId);
            if (!targetBug) return;

            // Trigger Modal for resolution note
            const modal = new ModalBuilder()
                .setCustomId(`modal_resolve_${targetBug.id}`)
                .setTitle(`Resolve ${targetBug.bugId}`);

            const noteInput = new TextInputBuilder()
                .setCustomId('resolution_note')
                .setLabel("Resolution Note for the User")
                .setStyle(TextInputStyle.Paragraph)
                .setPlaceholder("Explain how the bug was fixed...")
                .setRequired(true)
                .setMinLength(5)
                .setMaxLength(1000);

            modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(noteInput));

            await int.showModal(modal);

            try {
                const modalSubmit = await int.awaitModalSubmit({ time: 120000, filter: (i: any) => i.customId === `modal_resolve_${targetBug.id}` && i.user.id === interaction.user.id });
                

                const resolutionNote = modalSubmit.fields.getTextInputValue('resolution_note');

                // 1. Update Database Status
                const updatedBug = await prisma.bugReport.update({
                    where: { id: targetBug.id },
                    data: { status: "FIXED" }
                });

                // 2. Grant Bug Hunter Badge
                let dbUser = await prisma.user.findUnique({ where: { id: targetBug.userId } });
                if (!dbUser) dbUser = await prisma.user.create({ data: { id: targetBug.userId } });
                
                let badges = dbUser.badges || [];
                let badgeGranted = false;
                if (!badges.includes("bug_hunter")) {
                    badges.push("bug_hunter");
                    await prisma.user.update({
                        where: { id: targetBug.userId },
                        data: { badges }
                    });
                    badgeGranted = true;
                }

                // 3. Edit original Webhook Message
                if (targetBug.webhookMsgId && Webhooks.bug_logs) {
                    try {
                        const webhook = new WebhookClient({ url: Webhooks.bug_logs });
                        const updatedEmbed = await getBugEmbed(updatedBug, client);
                        await webhook.editMessage(targetBug.webhookMsgId, { embeds: [updatedEmbed] });
                    } catch (e) {
                        client.logger.log(`Failed to edit webhook for ${targetBug.bugId}: ${e}`, "error");
                    }
                }

                // 4. DM the Reporting User
                let dmSuccess = false;
                try {
                    const discordUser = await client.users.fetch(targetBug.userId);
                    if (discordUser) {
                        let dmContent = `### 🐛 Bug Report Resolved\nHello! The bug you reported (\`${targetBug.bugId}\`) has been patched by our developers!\n\n**Developer Note:**\n\`\`\`${resolutionNote}\`\`\``;
                        
                        if (badgeGranted) {
                            dmContent += `\n\n🎉 **Reward Granted!** As a thank you for your help, you have been permanently awarded the 🐛 **Bug Hunter** badge! Use \`/profile\` to view it!`;
                        }

                        await discordUser.send({
                            components: [{
                                type: 17,
                                components: [{ type: 10, content: dmContent }]
                            }],
                            flags: 32768
                        });
                        dmSuccess = true;
                    }
                } catch (e) {
                    // User has DMs disabled
                }

                // 5. Moderation Log
                if (client.webhookLogger) {
                    client.webhookLogger.sendModerationLog("Bug Report Resolved", `Developer resolved a user bug report.`, "green", [
                        { name: "Bug ID", value: `\`${targetBug.bugId}\``, inline: true },
                        { name: "Reported By", value: `${targetBug.userTag} (${targetBug.userId})`, inline: true },
                        { name: "Resolved By", value: `${interaction.user.tag} (${interaction.user.id})`, inline: true },
                        { name: "Resolution Note", value: resolutionNote.length > 1024 ? resolutionNote.substring(0, 1020) + "..." : resolutionNote, inline: false },
                        { name: "Reward", value: badgeGranted ? "Bug Hunter Badge Granted" : "None / Already Owned", inline: false }
                    ]);
                }

                // 6. Confirm to Developer
                await interaction.update({
                    components: [{
                        type: 17,
                        components: [{ type: 10, content: `${client.emoji.greentick} | Successfully resolved **${targetBug.bugId}**!\n- Database Updated\n- Webhook Edited\n- DM Sent: \`${dmSuccess ? 'Yes' : 'Failed (DMs Disabled)'}\`\n- Badge Granted: \`${badgeGranted ? 'Yes' : 'Already Owned'}\`` }]
                    }]
                });
                
                collector.stop();
            } catch (err) {
                // Modal timeout or other error
            }
        });
    }
};
