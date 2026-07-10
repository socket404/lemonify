import { ApplicationCommandOptionType } from "discord.js";
import { sendError, sendSuccess } from "../../utils/responseHelper";

export default {
  name: "loop",
    cooldown: { user: 3, guild: 0 },
  aliases: ['l'],
  category: "Queue",
  description: "Toggles loop mode.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  playing: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = message.client.manager.get(message.guild.id);

    if (!args.length) {
      const loopStatus = player.trackRepeat ? "Track" : player.queueRepeat ? "Queue" : "None";
      return sendError(message, `Please specify whether you want to loop the track or the queue.\n\nCurrent Loop Status: **${loopStatus}**\n\nUsage: \n\`${prefix}loop track\` to toggle looping the track.\n\`${prefix}loop queue\` to toggle looping the queue.`);
    }

    const action = args[0].toLowerCase();
    if (action === "track" || action === "song") {
      player.setTrackRepeat(!player.trackRepeat);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      
      const emojiId = client.emoji.loop.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      return sendSuccess(message, `**Loop Track Is Now ${player.trackRepeat ? "Enabled" : "Disabled"}**`, "loop");
    } else if (action === "queue") {
      player.setQueueRepeat(!player.queueRepeat);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      
      const emojiId = client.emoji.loop.match(/:(\d+)>/)?.[1];
      if (emojiId) message.react(emojiId).catch(() => {});

      return sendSuccess(message, `**Loop Queue Is Now ${player.queueRepeat ? "Enabled" : "Disabled"}**`, "loop");
    } else {
      return sendError(message, `Invalid option. Please use \`track\` or \`queue\`.\n> **Usage:** \`${prefix}loop <track|queue>\``);
    }
  },
  options: [
    {
      name: "type",
      description: "Type of loop",
      required: true,
      type: ApplicationCommandOptionType.String,
      choices: [
        { name: "Track", value: "track" },
        { name: "Queue", value: "queue" }
      ]
    }
  ],

  run: async (client: any, interaction: any) => {
    

    const player = interaction.client.manager.get(interaction.guildId);
    const action = interaction.options.getString("type");

    if (action === "track") {
      player.setTrackRepeat(!player.trackRepeat);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      return sendSuccess(interaction, `**Loop Track Is Now ${player.trackRepeat ? "Enabled" : "Disabled"}**`, "loop");
    } else if (action === "queue") {
      player.setQueueRepeat(!player.queueRepeat);
      const { queueUpdate } = require("../../utils/playerUpdateManager");
      queueUpdate(client, player).catch(() => {});
      return sendSuccess(interaction, `**Loop Queue Is Now ${player.queueRepeat ? "Enabled" : "Disabled"}**`, "loop");
    }
  }
};
