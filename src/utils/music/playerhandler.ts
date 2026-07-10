import { sendInfo, sendError } from "../responseHelper";

async function oops(channel: any, args: string): Promise<void> {
  try {
    const m = await sendError({ channel, client: channel.client }, args, false);
  } catch (e) {
    console.error(e);
  }
}

export async function playerhandler(query: string, player: any, message: any): Promise<any> {
  // 1. Voice Channel Connection Safety
  if (!message.guild.members.me.voice.channel || player.state !== "CONNECTED") {
    try {
      await player.connect();
    } catch (e) {
      return await oops(message.channel, `Failed to connect to voice channel: ${e}`);
    }
  }

  // 2. Search Execution
  let s: any;
  try {
    s = await player.search(query, message.author || message.user);
  } catch (e) {
    return await oops(message.channel, `Error searching for \`${query}\`: ${e}`);
  }

  if (!s || s.loadType === "LOAD_FAILED" || s.loadType === "NO_MATCHES") {
    if (!player.queue.current) player.destroy();
    return await oops(message.channel, s?.loadType === "NO_MATCHES" ? `No results found for ${query}` : `Failed to load ${query}`);
  }

  // 3. Queue Logic
  let addedMessage = "";

  if (s.loadType === "PLAYLIST_LOADED") {
    player.queue.add(s.tracks);
    addedMessage = `Added \`[ ${s.tracks.length} ]\` tracks from [${s.playlist.name}](${query}) to the queue.`;
  } else if (s.loadType === "SEARCH_RESULT" || s.loadType === "TRACK_LOADED") {
    player.queue.add(s.tracks[0]);
    addedMessage = `Added [${s.tracks[0].title}](${s.tracks[0].uri}) to the queue.`;
  } else {
    return await oops(message.channel, `No results found for ${query}`);
  }

  // 4. Play Logic Trigger
  if (player.state === "CONNECTED" && !player.playing && !player.paused) {
    await player.play();
  }

  const m = await sendInfo(message, addedMessage, false);
}

export async function buttonReply(int: any, args: string, colorParam?: string) {
  const payload = {
    components: [
      {
        type: 17,
        components: [
          { type: 10, content: `### ℹ️ Information\n${args}` },
          { type: 14, divider: true },
          { type: 10, content: `-# Lemonify • Music` }
        ]
      }
    ],
    flags: 32768
  };
  
  if (int.replied) {
    await int.editReply(payload);
  } else {
    await int.followUp(payload);
  }

  setTimeout(async () => {
    if (int && !int.ephemeral) {
      await int.deleteReply().catch(() => {});
    }
  }, 2000);
}

export { oops };
