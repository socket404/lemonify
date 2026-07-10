import { Message, Client } from "discord.js";
import { convertTime } from "../../utils/convert";

export default {
  name: "songinfo",
    cooldown: { user: 3, guild: 0 },
  aliases: ["trackinfo", "artist", "album"],
  category: "Discovery",
  description: "Display detailed information about the currently playing song.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message: Message, args: string[], client: any, prefix: string) => {
    const player = client.manager.get(message.guildId);
    return message.reply(getSongInfoPayload(client, message.author, player));
  },

  run: async (client: any, interaction: any) => {
    const player = client.manager.get(interaction.guildId);
    const payload = getSongInfoPayload(client, interaction.user, player);
    return interaction.reply(payload);
  }
};

export const getSongInfoPayload = (client: any, user: any, player: any) => {
  const rcross = client.emoji.redcross;
  const infoEmoji = client.emoji.info || "ℹ️";

  if (!player || !player.queue.current) {
    return {
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `${rcross} | There is no music playing.`
            },
            {
              type: 14,
              divider: true
            },
            {
              type: 10,
              content: `-# Lemonify • Music • Requested by @${user.username}`
            }
          ]
        }
      ],
      flags: 32768
    };
  }

  const song = player.queue.current;
  const thumbnail = typeof song.displayThumbnail === "function" ? song.displayThumbnail("3") : (song.thumbnail || null);
  const support = client.config.links.support;

  const components: any[] = [
    {
      type: 10,
      content: `### ${infoEmoji} Song Information\n\n` +
               `• **Title:** [${song.title}](${song.uri ?? support})\n` +
               `• **Artist / Author:** ${song.author || "Unknown"}\n` +
               `• **Duration:** \`${convertTime(song.duration)}\` (${song.duration} ms)\n` +
               `• **Requester:** <@${song.requester.id}> (${song.requester.username || song.requester})\n` +
               `• **Streamable:** ${song.isStream ? "Yes 🔴" : "No 🎧"}`
    },
    {
      type: 14,
      divider: true
    }
  ];

  if (thumbnail && typeof thumbnail === "string" && thumbnail.startsWith("http")) {
    components.push({
      type: 12,
      items: [
        {
          media: { url: thumbnail },
          description: `${song.title}`
        }
      ]
    });
    components.push({
      type: 14,
      divider: true
    });
  }

  components.push({
    type: 10,
    content: `-# Lemonify • Music • Requested by @${user.username}`
  });

  return {
    components: [
      {
        type: 17,
        components
      }
    ],
    flags: 32768
  };
};
