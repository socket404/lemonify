import { ApplicationCommandOptionType, version as djsVersion } from "discord.js";
import os from "os";

export default {
  name: "sysinfo",
  aliases: ["stats", "node"],
  category: "Developer",
  description: "Displays detailed system and Lavalink node statistics.",
  args: false,
  usage: "",
  userPerms: [],
  owner: true,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,

  execute: async (message: any, args: string[], client: any, prefix: string) => {
    return handleSysinfo(client, message, false);
  },
  
  options: [],

  run: async (client: any, interaction: any) => {
    
    return handleSysinfo(client, interaction, true);
  }
};

async function handleSysinfo(client: any, ctx: any, isInteraction: boolean) {
  const gtick = client.emoji.greentick;

  // System Stats
  const uptime = formatUptime(process.uptime());
  const cpuModel = os.cpus()[0]?.model || "Unknown CPU";
  const cpuCores = os.cpus().length;
  const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
  const freeMem = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
  const usedMem = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
  
  // Bot Stats
  const servers = client.guilds.cache.size;
  const users = client.users.cache.size;
  const ping = client.ws.ping;
  
  // Node Stats (Shoukaku)
  let nodeStats = "";
  if (client.manager && client.manager.shoukaku) {
    const nodes = client.manager.shoukaku.nodes;
    if (nodes.size > 0) {
      nodes.forEach((node: any, name: string) => {
        const state = node.state === 1 ? "🟢 Connected" : "🔴 Disconnected";
        const players = node.stats ? node.stats.players : 0;
        const playing = node.stats ? node.stats.playingPlayers : 0;
        const uptimeNode = node.stats ? formatUptime(node.stats.uptime / 1000) : "N/A";
        
        nodeStats += `**Node [${name}]**\n`;
        nodeStats += `> Status: ${state}\n`;
        nodeStats += `> Uptime: \`${uptimeNode}\`\n`;
        nodeStats += `> Players: \`${playing} / ${players}\`\n\n`;
      });
    } else {
      nodeStats = "> No nodes configured or found.";
    }
  } else {
    nodeStats = "> Lavalink Manager (Shoukaku) not initialized.";
  }

  const container = {
    type: 17,
    components: [
      {
        type: 10,
        content: `### ${gtick} | Lemonify System Dashboard\n\n**Bot Statistics**\n> **Servers:** ${servers}\n> **Users:** ${users}\n> **Latency:** ${ping}ms\n> **Uptime:** ${uptime}\n\n**Host System**\n> **OS:** ${os.type()} ${os.release()}\n> **CPU:** ${cpuCores} Core(s)\n> **RAM:** ${usedMem} MB / ${totalMem} GB\n\n**Dependencies**\n> **Node.js:** ${process.version}\n> **Discord.js:** v${djsVersion}\n\n**Lavalink Nodes**\n${nodeStats}`
      },
      { type: 14, divider: true },
      { type: 10, content: `-# Lemonify • System • Requested by @${isInteraction ? ctx.user.username : ctx.author.username}` }
    ]
  };

  if (isInteraction) {
    if (ctx.deferred || ctx.replied) return ctx.editReply({ components: [container] }).catch(() => {});
    return ctx.reply({ components: [container], flags: 32768 }).catch(() => {});
  } else {
    return ctx.reply({ components: [container], flags: 32768 }).catch(() => {});
  }
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor(seconds % (3600 * 24) / 3600);
  const m = Math.floor(seconds % 3600 / 60);
  const s = Math.floor(seconds % 60);
  return `${d > 0 ? d + 'd ' : ''}${h}h ${m}m ${s}s`;
}
