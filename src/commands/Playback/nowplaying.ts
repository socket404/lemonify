import { ApplicationCommandOptionType } from "discord.js";

const sharedNowPlayingLogic = async (client: any, context: any, isInteraction: boolean) => {
  const gtick = client.emoji.greentick;
  const rcross = client.emoji.redcross;
  const guildId = context.guildId || context.guild.id;
  const player = client.manager.get(guildId);

  const sendResponse = (content: string) => {
    const payload = {
      components: [
        {
          type: 17,
          components: [
            { type: 10, content },
            { type: 14, divider: true },
            { type: 10, content: `-# Lemonify • Music • Requested by @${(context.user || context.author).username}` }
          ]
        }
      ],
      flags: 32768
    };
    return isInteraction ? context.reply(payload) : context.reply(payload);
  };

  if (!player || !player.queue.current) {
    return sendResponse(`${rcross} | There is no music playing.`);
  }

  if (!player.nowPlayingMessage) {
    return sendResponse(`${rcross} | The player card could not be found to move.`);
  }

  const oldMsg = player.nowPlayingMessage;
  const fileUrl = oldMsg.attachments.first()?.url;
  const components = oldMsg.components;

  if (!fileUrl) {
    return sendResponse(`${rcross} | The player card image is no longer available to move.`);
  }

  try {
    // Delete the old player card
    await oldMsg.delete().catch(() => {});

    // Retrieve the cached image buffer from RAM (Instant, Zero Network/CPU Overhead)
    let buffer = player.currentCardBuffer;
    
    // Fallback: If bot restarted and buffer was lost from RAM, quickly regenerate it
    if (!buffer) {
      const { generatePlayerCard } = require("../../utils/playerCard");
      const attachment = await generatePlayerCard(client, player);
      buffer = attachment.attachment;
    }

    // Re-send the player card at the bottom of the chat instantly
    const channel = client.channels.cache.get(context.channelId);
    const newMsg = await channel.send({
      files: [{ attachment: buffer, name: "nowplaying.png" }],
      components: components
    });

    // Update the player reference so future queueUpdates target this new message
    if (typeof player.setNowplayingMessage === "function") {
      player.setNowplayingMessage(newMsg);
    } else {
      player.nowPlayingMessage = newMsg;
    }

    // Acknowledge silently
    if (isInteraction) {
      await context.deferReply({ ephemeral: true }).catch(() => {});
      await context.deleteReply().catch(() => {});
    } else if (context.deletable) {
      await context.delete().catch(() => {});
    }
    
    return;
  } catch (error) {
    console.error("[NowPlaying Error]:", error);
    return sendResponse(`${rcross} | An error occurred while moving the player card.`);
  }
};

export default {
  name: "nowplaying",
  cooldown: { user: 5, guild: 0 },
  aliases: ["np"],
  category: "Playback",
  description: "Brings the current Player Card to the bottom of the chat.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    await sharedNowPlayingLogic(client, message, false);
  },
  run: async (client: any, interaction: any) => {
    await sharedNowPlayingLogic(client, interaction, true);
  }
};

