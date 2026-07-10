import { ButtonBuilder, ActionRowBuilder, ButtonStyle } from "discord.js";

export default {
    name: "website",
    cooldown: { user: 5, guild: 0 },
    category: "System",
    aliases: ["web", "wb"],
    description: "Gives You the link of Bot's Website.",
    args: false,
    usage: "",
    userPerms: [],
    owner: false,
    execute: async (message: any, args: any, client: any, prefix: string) => {
        const website = client.config.links.website;
        const emojiwebsite = client.emoji.website;
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Website").setStyle(ButtonStyle.Link).setEmoji(emojiwebsite).setURL(website)
        );
        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 🌐 Website\nClick the button below to visit my official website!\n-# Lemonify • Information • Requested by @${message.author.username}`
                }
            ]
        };
        return message.reply({ components: [container, row as any], flags: 32768 });
    },

    run: async (client: any, interaction: any) => {
        const website = client.config.links.website;
        const emojiwebsite = client.emoji.website;
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Website").setStyle(ButtonStyle.Link).setEmoji(emojiwebsite).setURL(website)
        );
        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 🌐 Website\nClick the button below to visit my official website!\n-# Lemonify • Information • Requested by @${interaction.user.username}`
                }
            ]
        };
        return interaction.reply({ components: [container, row as any], flags: 32768 });
    }
};
