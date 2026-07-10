import { ButtonBuilder, ActionRowBuilder, ButtonStyle } from "discord.js";

export default {
    name: "about",
    cooldown: { user: 5, guild: 0 },
    category: "System",
    aliases: ["info"],
    description: "Shows Information about me.",
    args: false,
    usage: "",
    userPerms: [],
    owner: false,
    
    execute: async (message: any, args: any, client: any, prefix: string) => {
        const support = client.config.links.support;
        const invite = client.config.links.invite;
        const website = client.config.links.website;
        const emojiwebsite = client.emoji.website;
        const emojiinvite = client.emoji.invite;
        const emojisupport = client.emoji.support;

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Invite").setStyle(ButtonStyle.Link).setEmoji(emojiinvite).setURL(invite),
            new ButtonBuilder().setLabel("Support").setStyle(ButtonStyle.Link).setEmoji(emojisupport).setURL(support),
            new ButtonBuilder().setLabel("Website").setStyle(ButtonStyle.Link).setEmoji(emojiwebsite).setURL(website)
        );

        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 👋 About Me\nGreetings! I am **__${client.user.username}__**, an elite music bot built to deliver a breathtaking audio experience directly to your server.\n\n**✨ Core Features**\n*   **Crystal Clear Audio**: Lag-free, high-fidelity streaming from multiple platforms.\n*   **24/7 Playback**: Keep the music going around the clock without interruptions.\n*   **Audio Filters**: Customize your listening with Bassboost, Nightcore, Vaporwave, and more.\n*   **Beautiful Aesthetics**: Stunning canvas profiles, custom UIs, and dynamic player cards.\n\nUnleash my full potential by typing \`${prefix}help\` to see all commands.\nLet's dive into the melody! 🎶`
                },
                {
                    type: 14,
                    divider: true
                },
                {
                    type: 10,
                    content: `-# Lemonify • Information • Requested by @${message.author.username}`
                }
            ]
        };

        return message.reply({ components: [container, row as any], flags: 32768 });
    },

    run: async (client: any, interaction: any, prefix: string) => {
        const support = client.config.links.support;
        const invite = client.config.links.invite;
        const website = client.config.links.website;
        const emojiwebsite = client.emoji.website;
        const emojiinvite = client.emoji.invite;
        const emojisupport = client.emoji.support;

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Invite").setStyle(ButtonStyle.Link).setEmoji(emojiinvite).setURL(invite),
            new ButtonBuilder().setLabel("Support").setStyle(ButtonStyle.Link).setEmoji(emojisupport).setURL(support),
            new ButtonBuilder().setLabel("Website").setStyle(ButtonStyle.Link).setEmoji(emojiwebsite).setURL(website)
        );

        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 👋 About Me\nGreetings! I am **__${client.user.username}__**, an elite music bot built to deliver a breathtaking audio experience directly to your server.\n\n**✨ Core Features**\n*   **Crystal Clear Audio**: Lag-free, high-fidelity streaming from multiple platforms.\n*   **24/7 Playback**: Keep the music going around the clock without interruptions.\n*   **Audio Filters**: Customize your listening with Bassboost, Nightcore, Vaporwave, and more.\n*   **Beautiful Aesthetics**: Stunning canvas profiles, custom UIs, and dynamic player cards.\n\nUnleash my full potential by typing \`${prefix}help\` to see all commands.\nLet's dive into the melody! 🎶`
                },
                {
                    type: 14,
                    divider: true
                },
                {
                    type: 10,
                    content: `-# Lemonify • Information • Requested by @${interaction.user.username}`
                }
            ]
        };

        return interaction.reply({ components: [container, row as any], flags: 32768 });
    }
};
