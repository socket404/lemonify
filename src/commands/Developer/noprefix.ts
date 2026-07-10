import { ApplicationCommandOptionType } from "discord.js";

export default {
    name: "noprefix",
    aliases: ["np"],
    category: "Developer",
    description: "Manage the noprefix list.",
    usage: "<add/remove/list> [userId]",
    args: true,
    permission: [],
    owner: true,
    execute: async (message: any, args: string[], client: any) => {
        const subCommand = args.shift()?.toLowerCase();
        const rcross = client.emoji.redcross || "❌";
        const gtick = client.emoji.greentick || "✅";
        const info = client.emoji.info || "ℹ️";

        if (!client.owner.includes(message.author.id)) return;

        // V2 Container Helper
        const sendV2Reply = (content: string) => {
            return message.reply({
                components: [{
                    type: 17,
                    components: [
                        { type: 10, content: content },
                        { type: 14, divider: true },
                        { type: 10, content: `-# Lemonify • Noprefix System • Requested by @${message.author.username}` }
                    ]
                }],
                flags: 32768
            });
        };

        if (subCommand === "add") {
            const targetId = args[0];
            if (!targetId || !/^\d{17,19}$/.test(targetId)) {
                return sendV2Reply(`### ${rcross} Invalid Format\nPlease provide a valid numeric User ID.\n**Example:** \`!noprefix add 123456789012345678\``);
            }

            try {
                await client.users.fetch(targetId);
            } catch (error) {
                return sendV2Reply(`### ${rcross} Invalid User\nCould not find a Discord user with ID \`${targetId}\`.`);
            }

            const use = await client.db.get(`noprefix_${targetId}`);
            if (use) {
                return sendV2Reply(`### ${info} Already Added\nUser <@${targetId}> is already in the noprefix list.`);
            }

            await client.db.set(`noprefix_${targetId}`, true);
            client.cacheManager.setNoPrefix(targetId, true); // Update Cache

            if (client.webhookLogger) {
                client.webhookLogger.sendModerationLog("No-Prefix Granted", `A user was granted no-prefix privileges.`, "green", [
                    { name: "User ID", value: `\`${targetId}\``, inline: true },
                    { name: "Granted By", value: `${message.author.tag} (${message.author.id})`, inline: true }
                ]);
            }

            return sendV2Reply(`### ${gtick} Success\nUser <@${targetId}> has been **added** to the noprefix list.`);
        
        } else if (subCommand === "remove") {
            const targetId = args[0];
            if (!targetId || !/^\d{17,19}$/.test(targetId)) {
                return sendV2Reply(`### ${rcross} Invalid Format\nPlease provide a valid numeric User ID.\n**Example:** \`!noprefix remove 123456789012345678\``);
            }

            const use = await client.db.get(`noprefix_${targetId}`);
            if (!use) {
                return sendV2Reply(`### ${info} Not Found\nUser <@${targetId}> is not in the noprefix list.`);
            }

            await client.db.delete(`noprefix_${targetId}`);
            client.cacheManager.setNoPrefix(targetId, false); // Update Cache

            if (client.webhookLogger) {
                client.webhookLogger.sendModerationLog("No-Prefix Revoked", `A user's no-prefix privileges were removed.`, "red", [
                    { name: "User ID", value: `\`${targetId}\``, inline: true },
                    { name: "Revoked By", value: `${message.author.tag} (${message.author.id})`, inline: true }
                ]);
            }

            return sendV2Reply(`### ${gtick} Success\nUser <@${targetId}> has been **removed** from the noprefix list.`);
        
        } else if (subCommand === "list") {
            const users: string[] = [];
            const allDb = await client.db.all();
            for (const [key, value] of Object.entries(allDb)) {
                if (key.startsWith("noprefix_") && value) {
                    const userId = key.split("_")[1];
                    users.push(`<@${userId}> | \`${userId}\``);
                }
            }

            if (users.length === 0) {
                return sendV2Reply(`### ${info} Empty List\nThere are currently no users in the noprefix list.`);
            }

            const listContent = users.map((u, i) => `**${i + 1}.** ${u}`).join("\n");
            
            return message.reply({
                components: [{
                    type: 17,
                    components: [
                        { type: 10, content: `### 👑 Global Noprefix List\n${listContent}` },
                        { type: 14, divider: true },
                        { type: 10, content: `-# Lemonify • Noprefix System • Total: ${users.length}` }
                    ]
                }],
                flags: 32768
            });
        } else {
            return sendV2Reply(`### ${rcross} Invalid Subcommand\nAvailable commands: \`add\`, \`remove\`, \`list\``);
        }
    },
    run: async (client: any, interaction: any) => {
        try { await interaction.reply({ content: "This is a developer-only prefix command.", flags: 64 }); } catch (e) {}
    }
};
