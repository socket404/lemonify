import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";

export default {
  name: "invite",
    cooldown: { user: 5, guild: 0 },
  category: "System",
  aliases: ["addme","inv","support"],
  description: "Get the bot's invite link.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  
  execute: async (message: any, args: any, client: any, prefix: string) => {
    const invite = client.config.links.invite;
    const support = client.config.links.support;
    const emojiinvite = client.emoji.invite;
    const emojisupport = client.emoji.support;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Invite Me").setStyle(ButtonStyle.Link).setEmoji(emojiinvite).setURL(invite),
        new ButtonBuilder().setLabel("Support").setStyle(ButtonStyle.Link).setEmoji(emojisupport).setURL(support)
    );

    const container = {
        type: 17,
        components: [
            {
                type: 10,
                content: `### 📩 Invite Lemonify\nClick the buttons below to invite me to your server or join the support server for help!\n-# Lemonify • Information • Requested by @${message.author.username}`
            }
        ]
    };
    return message.reply({ components: [container, row as any], flags: 32768 });
  },

  run: async (client: any, interaction: any) => {
    const invite = client.config.links.invite;
    const support = client.config.links.support;
    const emojiinvite = client.emoji.invite;
    const emojisupport = client.emoji.support;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Invite Me").setStyle(ButtonStyle.Link).setEmoji(emojiinvite).setURL(invite),
        new ButtonBuilder().setLabel("Support").setStyle(ButtonStyle.Link).setEmoji(emojisupport).setURL(support)
    );

    const container = {
        type: 17,
        components: [
            {
                type: 10,
                content: `### 📩 Invite Lemonify\nClick the buttons below to invite me to your server or join the support server for help!\n-# Lemonify • Information • Requested by @${interaction.user.username}`
            }
        ]
    };
    return interaction.reply({ components: [container, row as any], flags: 32768 });
  }
};
