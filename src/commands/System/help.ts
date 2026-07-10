import { ApplicationCommandOptionType } from "discord.js";
import { prisma } from "../../db";

export default {
  name: "help",
  cooldown: { user: 5, guild: 0 },
  category: "System",
  aliases: ["h"],
  description: "Get help with all commands, or one specific command.",
  args: false,
  usage: "[command]",
  userPerms: [],
  owner: false,
  execute: async (message: any, args: any[], client: any) => {
    return handleHelp(message, args, client, false);
  },
  options: [
    {
      name: "command",
      description: "Specific command to get help for",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  run: async (client: any, interaction: any) => {
    
    const commandParam = interaction.options.getString("command");
    const args = commandParam ? [commandParam] : [];
    return handleHelp(interaction, args, client, true);
  },
};

const getCategories = (client: any) => [
  { name: "Playback", emoji: client.emoji.play || "🎵" },
  { name: "Session", emoji: client.emoji.join || "🎧" },
  { name: "Queue", emoji: client.emoji.queue || "📋" },
  { name: "Discovery", emoji: client.emoji.info || "🔍" },
  { name: "Profile", emoji: client.emoji.aowner || "👤" },
  { name: "Configuration", emoji: client.emoji.setting || "⚙️" },
  { name: "System", emoji: client.emoji.utility || "🤖" },
  { name: "Developer", emoji: client.emoji.blacklist || "👑" }
];

async function handleHelp(ctx: any, args: any[], client: any, isSlash: boolean) {
  const guildID = isSlash ? ctx.guildId : ctx.guild.id;
  const authorId = isSlash ? ctx.user.id : ctx.author.id;
  let prefix = client.prefix;

  const prefixData = await prisma.prefix.findUnique({ where: { guildId: guildID } });
  if (prefixData && prefixData.prefix) prefix = prefixData.prefix;

  const getDetailedCommandEmbed = (commandName: string) => {
    const command = client.commands.get(commandName.toLowerCase()) || client.commands.find((cmd: any) => cmd.aliases && cmd.aliases.includes(commandName.toLowerCase()));
    if (!command) return null;

    const aliases = command.aliases && command.aliases.length ? command.aliases.join(", ") : "None";
    const userPerms = command.userPerms && command.userPerms.length ? command.userPerms.join(", ") : "None";
    const botPerms = command.botPerms && command.botPerms.length ? command.botPerms.join(", ") : "None";

    return {
      type: 17,
      components: [
        { type: 10, content: `### ${client.emoji.info} Command Help: \`${command.name}\`` },
        { type: 14, divider: true },
        { type: 10, content: `> **Description:** ${command.description || "No description available."}\n> **Category:** ${command.category || "General"}\n> **Aliases:** \`${aliases}\`` },
        { type: 14, divider: true },
        { type: 10, content: `> **Usage:** \`${prefix}${command.name} ${command.usage || ''}\`\n> -# \`<>\` = required, \`[]\` = optional` },
        { type: 14, divider: true },
        { type: 10, content: `> **Requirements:**\n> **User Perms:** \`${userPerms}\` | **Bot Perms:** \`${botPerms}\`\n> **Player Required:** \`${command.player ? "Yes" : "No"}\`` }
      ]
    };
  };

  if (args.length) {
    const detailedView = getDetailedCommandEmbed(args[0]);
    if (!detailedView) {
      const msg = "That's not a valid command!";
      return ctx.reply(msg);
    }
    return ctx.reply({ components: [detailedView as any], flags: 32768 });
  }

  // 1. Welcome Container
  const getWelcomeContainer = () => {
    return {
      type: 17, // ComponentType.Container
      components: [
        {
          type: 9, // ComponentType.Section
          components: [
            {
              type: 10,
              content: `### 👋 Welcome to the Lemonify Help Center!\nLemonify is an advanced, high-performance Discord music bot designed to provide the highest quality audio experience.\n\n**__🚀 Quick Start Guide__**\n${client.emoji.whitedot} Join any Voice Channel and type \`${prefix}play <song/url>\`\n${client.emoji.whitedot} Type \`${prefix}help <command>\` for detailed information on specific commands.\n\n**__🤖 Bot Information__**\n${client.emoji.whitedot} **Global Prefix:** \`${prefix}\` (or tag <@${client.user.id}>)\n${client.emoji.whitedot} **Commands Available:** \`${client.commands.size}\`\n${client.emoji.whitedot} **Ping:** \`${client.ws.ping}ms\`\n\n${client.emoji.info} *Click the **View All Commands** button below to explore all features!*`
            }
          ],
          accessory: {
            type: 11,
            media: { url: client.user.displayAvatarURL({ extension: "png" }) }
          }
        },
        { type: 14, divider: true }, // Separator
        {
          type: 1, // Action Row inside Container
          components: [
            {
              type: 2, // Button
              style: 1, // Primary
              custom_id: "help_view_all",
              label: "View All Commands",
              emoji: { name: "📚" }
            },
            {
              type: 2, // Button
              style: 5, // Link
              label: "Invite",
              url: client.config.links.invite,
              emoji: { id: client.emoji.invite?.match(/:(\d+)>/)?.[1] }
            },
            {
              type: 2,
              style: 5,
              label: "Support",
              url: client.config.links.support,
              emoji: { id: client.emoji.support?.match(/:(\d+)>/)?.[1] }
            }
          ]
        }
      ]
    };
  };

  // 2. All Commands Container
  const getAllCommandsContainer = () => {
    const componentsList: any[] = [];
    componentsList.push({
      type: 9,
      components: [
        { type: 10, content: `### ${client.emoji.helpcategory} Lemonify Commands List\n**__Global Info:__**\n${client.emoji.whitedot} **Prefix:** \`${prefix}\`\n${client.emoji.whitedot} **Total:** \`${client.commands.size}\` commands\n\n${client.emoji.info} Type \`${prefix}help <command>\` for detailed usage.` }
      ],
      accessory: {
        type: 11,
        media: { url: client.user.displayAvatarURL({ extension: "png" }) }
      }
    });

    componentsList.push({ type: 14, divider: true });

    for (const cat of getCategories(client)) {
      if (cat.name === "Developer") {
        const ownerIds = client.owner || client.config?.ownerID || process.env.OWNER_IDS?.split(",") || [];
        if (!ownerIds.includes(authorId)) continue;
      }
      
      const cmds = client.commands.filter((c: any) => c.category === cat.name);
      if (cmds.size > 0) {
        componentsList.push({
          type: 10,
          content: `**${cat.emoji} ${cat.name} [${cmds.size}]**\n> ${cmds.map((c: any) => `\`${c.name}\``).join(", ")}\n`
        });
      }
    }

    componentsList.push({ type: 14, divider: true });
    componentsList.push({
      type: 1, // Action Row
      components: [
        {
          type: 2,
          style: 4, // Danger (Red)
          custom_id: "help_home",
          label: "Back to Home",
          emoji: { name: "🏠" }
        }
      ]
    });

    return { type: 17, components: componentsList };
  };

  const replyPayload = { components: [getWelcomeContainer() as any], flags: 32768 };
  const replyMessage = await ctx.reply(replyPayload);

  // 3. Collector Logic
  const collector = replyMessage.createMessageComponentCollector({ time: 120000 });

  collector.on("collect", async (interaction: any) => {
    if (interaction.user.id !== authorId) {
      return interaction.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | This menu is not for you.` }] }], flags: 32768 | 64 });
    }

    if (interaction.customId === "help_view_all") {
      await interaction.update({ components: [getAllCommandsContainer() as any] }).catch(e => console.error("UPDATE ERROR (help_view_all):", e));
    } else if (interaction.customId === "help_home") {
      await interaction.update({ components: [getWelcomeContainer() as any] }).catch(e => console.error("UPDATE ERROR (help_home):", e));
    }
  });

  collector.on("end", () => {
    replyMessage.edit({ components: [] }).catch(() => {});
  });
}
