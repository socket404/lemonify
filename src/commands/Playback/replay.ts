import { sendSuccess } from "../../utils/responseHelper";

export default {
  name: "replay",
    cooldown: { user: 3, guild: 0 },
  aliases: ["restart"],
  category: "Playback",
  description: "Replay the currently playing song from the beginning.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.get(message.guild.id);

      player.seek(0);

      // Run card updates in the background to avoid blocking the command response
      (async () => {
        const { queueUpdate } = require("../../utils/playerUpdateManager");
        await queueUpdate(client, player);
        if (player.nowPlayingMessage) {
          const { generatePlayerCard } = require("../../utils/playerCard");
          const attachment = await generatePlayerCard(client, player, player.queue.current);
          await player.nowPlayingMessage.edit({ files: [attachment] }).catch(() => {});
        }
      })().catch(() => {});

      const track = player.queue.current;

    const emojiId = client.emoji.play.match(/:(\d+)>/)?.[1];
    if (emojiId) message.react(emojiId).catch(() => {});

    return sendSuccess(message, `**Replaying**\n[${track.title}](${track.uri})\nfrom the beginning.`, "greentick");
  },

  run: async (client: any, interaction: any) => {
    

    const player = interaction.client.manager.get(interaction.guildId);

    player.seek(0);

      // Run card updates in the background to avoid blocking the command response
      (async () => {
        const { queueUpdate } = require("../../utils/playerUpdateManager");
        await queueUpdate(client, player);
        if (player.nowPlayingMessage) {
          const { generatePlayerCard } = require("../../utils/playerCard");
          const attachment = await generatePlayerCard(client, player, player.queue.current);
          await player.nowPlayingMessage.edit({ files: [attachment] }).catch(() => {});
        }
      })().catch(() => {});

      const track = player.queue.current;

      return sendSuccess(interaction, `**Replaying**\n[${track.title}](${track.uri})\nfrom the beginning.`, "greentick");
  }
};
