import moment from "moment";
require("moment-duration-format");

export default {
  name: "ping",
    cooldown: { user: 5, guild: 0 },
  category: "System",
  aliases: ["pong"],
  description: "Displays the bot's ping.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const emojiping = client.emoji.ping || "🏓";
    const container = {
      type: 17,
      components: [
        {
            type: 10,
            content: `### ${emojiping} Ping\n**Pong!** My current latency is **${client.ws.ping}ms**.\n-# Lemonify • Information • Requested by @${message.author.username}`
        }
      ]
    };
    return message.reply({ components: [container], flags: 32768 });
  },

  run: async (client: any, interaction: any) => {
    const emojiping = client.emoji.ping || "🏓";
    const container = {
      type: 17,
      components: [
        {
            type: 10,
            content: `### ${emojiping} Ping\n**Pong!** My current latency is **${client.ws.ping}ms**.\n-# Lemonify • Information • Requested by @${interaction.user.username}`
        }
      ]
    };
    return interaction.reply({ components: [container], flags: 32768 });
  }
};
