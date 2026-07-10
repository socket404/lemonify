import { safeDestroy } from "../../utils/functions";

export default {
  name: "rejoin",
  cooldown: { user: 3, guild: 0 },
  aliases: ["rj"],
  category: "Session",
  description: "Disconnects and reconnects the bot to the voice channel.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    
    const emojijoin = client.emoji.join;
    const rcross = client.emoji.redcross;
    const { channel } = message.member.voice;

    if (!channel) {
      return message.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `${rcross} | You must be in a voice channel to use this command!` }]
        }],
        flags: 32768
      });
    }

    let player = client.manager.get(message.guild.id);

    try {
      await message.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `### ${emojijoin} Reconnected\nSuccessfully secured a fresh connection to <#${channel.id}>!` }]
        }],
        flags: 32768
      });

      if (player) {
        if (player.state === "CONNECTED") {
          player.isRejoining = true;
          await safeDestroy(client, player);
        }
      }

      let newPlayer = await client.manager.create({
        guild: message.guild.id,
        voiceChannel: channel.id,
        textChannel: message.channel.id,
        volume: 80,
        selfDeafen: true,
      });
      
      if (newPlayer && newPlayer.state !== "CONNECTED") await newPlayer.connect();
      return;
    } catch (error) {
      console.error('Failed to rejoin voice channel:', error);
      return message.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `${rcross} | Failed to establish a connection. Please verify my voice permissions in <#${channel.id}>!` }]
        }],
        flags: 32768
      });
    }
  },
  run: async (client: any, interaction: any) => {
    
    const emojijoin = client.emoji.join;
    const rcross = client.emoji.redcross;
    const { channel } = interaction.member.voice;

    if (!channel) {
      return interaction.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `${rcross} | You must be in a voice channel to use this command!` }]
        }]
      , flags: 32768 | 64 });
    }

    let player = client.manager.get(interaction.guild.id);

    try {
      await interaction.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `### ${emojijoin} Reconnected\nSuccessfully secured a fresh connection to <#${channel.id}>!` }]
        }]
      , flags: 32768 | 64 });

      if (player && player.state === "CONNECTED") {
        player.isRejoining = true;
        await safeDestroy(client, player);
      }

      let newPlayer = await client.manager.create({
        guild: interaction.guild.id,
        voiceChannel: channel.id,
        textChannel: interaction.channel.id,
        volume: 80,
        selfDeafen: true,
      });
      
      if (newPlayer && newPlayer.state !== "CONNECTED") await newPlayer.connect();
      return;
    } catch (error) {
      console.error('Failed to rejoin voice channel via slash:', error);
      return interaction.reply({
        components: [{
          type: 17,
          components: [{ type: 10, content: `${rcross} | Failed to establish a connection. Please verify my voice permissions in <#${channel.id}>!` }]
        }]
      , flags: 32768 | 64 });
    }
  }
};
