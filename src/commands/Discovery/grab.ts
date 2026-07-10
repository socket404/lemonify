import { ActionRowBuilder, ButtonStyle, ButtonBuilder } from "discord.js";
import { convertTime } from "../../utils/convert";

export default {
  name: "grab",
    cooldown: { user: 3, guild: 0 },
  aliases: ["save"],
  category: "Discovery",
  description: "Grabs and sends you the song that is playing at the moment.",
  args: false,
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,

  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const player = message.client.manager.get(message.guild.id);
    const rcross = client.emoji.redcross;
    const gtick = client.emoji.greentick;

    if (!player || !player.queue.current) {
      return message.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | There is no music playing.` }
          ]
        }],
        flags: 32768
      });
    }

    const song = player.queue.current;
    const total = song.duration;
    const current = player.position;

    const dmContainer = {
      type: 17,
      components: [
        { type: 10, content: `### ${client.emoji.music} Grabbed Track Details` },
        { type: 14, divider: true },
        { type: 10, content: `> **Track:** [${song.title}](${song.uri})\n> **Author:** ${song.author || "Unknown"}\n> **Source:** ${song.sourceName || "Unknown"}\n> **Duration:** \`${convertTime(current)} / ${convertTime(total)}\`\n> **Requester:** <@${song.requester.id}>\n> **Saved From:** **${message.guild.name}**` },
        { type: 14, divider: true },
        { type: 10, content: `-# ${client.emoji.info} Lemonify • Saved by @${message.author.username}` }
      ]
    };

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setLabel("Search").setStyle(ButtonStyle.Link).setURL(song.uri)
    );

    message.author.send({
      components: [dmContainer, row as any],
      flags: 32768
    }).then(() => {
      message.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${gtick} | **Check your DMs!** I've sent you the track details.` }
          ]
        }],
        flags: 32768
      });
    }).catch((error: any) => {
      message.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | **Your DMs are closed!** Please open them and try again.` }
          ]
        }],
        flags: 32768
      });
    });
  },

  run: async (client: any, interaction: any) => {
    let player = interaction.client.manager.get(interaction.guildId);
    const rcross = client.emoji.redcross;
    const gtick = client.emoji.greentick;

    if (!player || !player.queue.current) {
      return interaction.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | There is no music playing.` }
          ]
        }],
        flags: 32768 | 64
      });
    }

    const song = player.queue.current;
    const total = song.duration;
    const current = player.position;

    const dmContainer = {
      type: 17,
      components: [
        { type: 10, content: `### ${client.emoji.music} Grabbed Track Details` },
        { type: 14, divider: true },
        { type: 10, content: `> **Track:** [${song.title}](${song.uri})\n> **Author:** ${song.author || "Unknown"}\n> **Source:** ${song.sourceName || "Unknown"}\n> **Duration:** \`${convertTime(current)} / ${convertTime(total)}\`\n> **Requester:** <@${song.requester.id}>\n> **Saved From:** **${interaction.guild.name}**` },
        { type: 14, divider: true },
        { type: 10, content: `-# ${client.emoji.info} Lemonify • Saved by @${interaction.user.username}` }
      ]
    };

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setLabel("Search").setStyle(ButtonStyle.Link).setURL(song.uri)
    );

    const user = client.users.cache.get(interaction.user.id) || await client.users.fetch(interaction.user.id);
    
    user.send({
      components: [dmContainer, row as any],
      flags: 32768
    }).then(() => {
      interaction.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${gtick} | **Check your DMs!** I've sent you the track details.` }
          ]
        }],
        flags: 32768 | 64
      });
    }).catch((error: any) => {
      interaction.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | **Your DMs are closed!** Please open them and try again.` }
          ]
        }],
        flags: 32768 | 64
      });
    });
  }
};
