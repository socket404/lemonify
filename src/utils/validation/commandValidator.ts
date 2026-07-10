import { PermissionsBitField } from "discord.js";
import { prisma } from "../../db";
import Lemonify from "../../structures/Client";
import { sendError } from "../responseHelper";

export async function validateCommand(
  client: Lemonify,
  context: any, // Can be Message or CommandInteraction
  command: any,
  isInteraction: boolean = false
): Promise<boolean> {
  const author = isInteraction ? context.user : context.author;
  const member = context.member;
  const guild = context.guild;
  const channel = context.channel;

  // 0. Maintenance Mode Check
  if (client.maintenance?.enabled) {
    if (!client.owner.includes(author.id)) {
      const reason = client.maintenance.reason || "Scheduled maintenance is in progress.";
      await sendError(context, `🛠️ **Maintenance Mode Active**\n\nLemonify is currently undergoing maintenance and commands are disabled for all users.\n> **Reason:** ${reason}\n\n*Please try again later. Thank you for your patience!*`);
      return false;
    }
  }

  // 1. Blacklist Check
  try {
    const isBlacklisted = await client.cacheManager.getBlacklist(author.id);
    if (isBlacklisted) {
      if (client.webhookLogger) {
        client.webhookLogger.sendSecurityLog("Blacklisted User Attempt", `A blacklisted user tried to execute a command.`, [
          { name: "User", value: `${author.tag} (${author.id})`, inline: true },
          { name: "Command", value: `\`/${command.name}\``, inline: true }
        ]);
      }
      await sendError(context, `You are blacklisted from using any commands!\nFeeling Ashamed? Join [**Appeal Server!!**](https://discord.gg/8T2yzHDuku)`);
      return false;
    }
  } catch (e) {
    console.error("Validator [Blacklist] Error:", e);
  }

  // 2. Rate Limiting (DOS Protection)
  if (!client.owner.includes(author.id)) {
    const { globalRateLimiter } = require("../../utils/RateLimiter");
    const isLimited = globalRateLimiter.isRateLimited(author.id, { limit: 5, timeWindow: 5000 });
    if (isLimited) {
      if (client.webhookLogger) {
        client.webhookLogger.sendSecurityLog("Rate Limit Triggered", `User was rate limited globally for spamming commands.`, [
          { name: "User", value: `${author.tag} (${author.id})`, inline: true },
          { name: "Command", value: `\`/${command.name}\``, inline: true }
        ]);
      }
      await sendError(context, "⏳ Whoa, slow down! You are being rate-limited. Please wait a few seconds.");
      return false;
    }
  }

  // 3. Bot Permissions
  if (command.botPerms) {
    if (!guild.members.me?.permissions.has(PermissionsBitField.resolve(command.botPerms))) {
      await sendError(context, `I don't have **\`${command.botPerms}\`** permission in ${channel.toString()} to execute this **\`${command.name}\`** command.`);
      return false;
    }
  }

  // 4. User Permissions
  if (command.userPerms) {
    if (!member?.permissions.has(PermissionsBitField.resolve(command.userPerms))) {
      await sendError(context, `You don't have **\`${command.userPerms}\`** permission in ${channel.toString()} to execute this **\`${command.name}\`** command.`);
      return false;
    }
  }

  // 5. Owner Only Check
  if (command.owner) {
    if (client.owner && !client.owner.includes(author.id)) {
      if (client.webhookLogger) {
        client.webhookLogger.sendSecurityLog("Owner Spoofing Attempt", `A standard user attempted to execute an Owner-Only command.`, [
          { name: "User", value: `${author.tag} (${author.id})`, inline: true },
          { name: "Command", value: `\`/${command.name}\``, inline: true }
        ]);
      }
      await sendError(context, `This command can only be executed by my developers.`);
      return false;
    }
  }

  // 6. Player Existence Check
  const player = client.manager.get(guild.id);
  if (command.player && !player) {
    await sendError(context, `There is no active music session in this server.`);
    return false;
  }

  // 7. Playing Check (Requires track to be actively playing)
  if (command.playing && (!player || !player.queue.current)) {
    await sendError(context, `There is no music playing right now.`);
    return false;
  }

  // 8. Voice Channel Checks
  if (command.inVoiceChannel) {
    const vc = member?.voice?.channel;
    if (!vc) {
      await sendError(context, `You must be in a voice channel to use this command.`);
      return false;
    }
    if (!guild.members.me?.permissions.has(PermissionsBitField.resolve(["Speak", "Connect"]))) {
      await sendError(context, `I don't have enough permissions to execute this command! Please give me permission to \`CONNECT\` or \`SPEAK\`.`);
      return false;
    }
    if (!guild.members.me?.permissionsIn(vc).has(PermissionsBitField.resolve(["Speak", "Connect"]))) {
      await sendError(context, `I don't have enough permissions to connect to your VC! Please give me permission to \`CONNECT\` or \`SPEAK\`.`);
      return false;
    }
  }

  // 9. Same Voice Channel Check
  if (command.sameVoiceChannel) {
    if (guild.members.me?.voice?.channel) {
      if (guild.members.me.voice.channelId !== member?.voice?.channelId) {
        await sendError(context, `You must be in the same voice channel as me to use this command.`);
        return false;
      }
    }
  }



  return true; // All validations passed
}
