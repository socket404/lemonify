import { PermissionFlagsBits } from "discord.js";
import { safeDestroy } from "../../utils/functions";

export default {
  name: "join",
  cooldown: { user: 3, guild: 0 },
  aliases: ["j"],
  category: "Session",
  description: "Summons the bot to your voice channel.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    const rcross = client.emoji.redcross;
    const emojijoin = client.emoji.join;

    let player = client.manager.players.get(message.guild.id);
    const meVoiceChannel = message.guild.members.me.voice.channelId;

    if (player && !meVoiceChannel) {
      await safeDestroy(client, player);
      player = null;
    }

    if (player && meVoiceChannel) {
      return await message.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | I'm already connected to the <#${player.voiceChannel}> voice channel!` },
            { type: 14, divider: true },
            { type: 10, content: `-# Lemonify • Session • Requested by @${message.author.username}` }
          ]
        }],
        flags: 32768
      });
    }

    const { channel } = message.member.voice;

    player = await message.client.manager.create({
      guild: message.guild.id,
      voiceChannel: channel.id,
      textChannel: message.channel.id,
      volume: 80,
      selfDeafen: true,
    });
    
    if (player && player.state !== "CONNECTED") await player.connect();

    // React to user's message
    const emojiId = emojijoin.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    const reply = await message.reply({
      components: [{
        type: 17,
        components: [
          { type: 10, content: `### ${emojijoin} Joined Voice Channel\nSuccessfully joined <#${channel.id}> and bound to <#${message.channel.id}>` },
          { type: 14, divider: true },
          { type: 10, content: `-# Lemonify • Session • Requested by @${message.author.username}` }
        ]
      }],
      flags: 32768
    });
    
    setTimeout(() => reply.delete().catch(() => {}), 5000);
    return reply;
  },

  run: async (client: any, interaction: any) => {
    const rcross = client.emoji.redcross;
    const emojijoin = client.emoji.join;
    
    let player = client.manager.players.get(interaction.guildId);
    const meVoiceChannel = interaction.guild.members.me.voice.channelId;

    if (player && !meVoiceChannel) {
      await safeDestroy(client, player);
      player = null;
    }

    if (player && meVoiceChannel) {
      return await interaction.reply({
        components: [{
          type: 17,
          components: [
            { type: 10, content: `${rcross} | I'm already connected to the <#${player.voiceChannel}> voice channel!` }
          ]
        }],
        flags: 32768 | 64
      });
    }
    
    const { channel } = interaction.member.voice;

    await interaction.reply({
      components: [{
        type: 17,
        components: [
          { type: 10, content: `### ${emojijoin} Joined Voice Channel\nSuccessfully joined <#${channel.id}> and bound to <#${interaction.channel.id}>` }
        ]
      }],
      flags: 32768 | 64
    });

    player = await client.manager.create({
      guild: interaction.guildId,
      textChannel: interaction.channelId,
      voiceChannel: interaction.member.voice.channelId,
      selfDeafen: true,
      volume: 80
    });
    
    if (player && player.state !== "CONNECTED") await player.connect();

    return;
  }
};
