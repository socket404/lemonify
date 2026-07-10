
export default {
    name: "uptime",
    cooldown: { user: 5, guild: 0 },
    category: "System",
    aliases: [ "upt" ],
    description: "Shows The Uptime Of The Bot",
    args: false,
    usage: "",
    permission: [],
    owner: false,
    execute: async (message: any, args: any[], client: any, prefix: string) => {  
        const duration1 = Math.round((Date.now() - message.client.uptime) / 1000);
        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 🕒 Uptime\nI have been online since <t:${duration1}:R>.\n-# Lemonify • Information • Requested by @${message.author.username}`
                }
            ]
        };
        return message.reply({ components: [container], flags: 32768 });
    },

    run: async (client: any, interaction: any) => {
        const duration1 = Math.round((Date.now() - client.uptime) / 1000);
        const container = {
            type: 17,
            components: [
                {
                    type: 10,
                    content: `### 🕒 Uptime\nI have been online since <t:${duration1}:R>.\n-# Lemonify • Information • Requested by @${interaction.user.username}`
                }
            ]
        };
        return interaction.reply({ components: [container], flags: 32768 });
    }
};
