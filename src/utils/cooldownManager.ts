import { sendError } from "./responseHelper";

// Memory cache to track who has already received a warning, to prevent spam/rate-limits
const warnedUsers = new Set<string>();

export const handleCooldown = (client: any, context: any, command: any, isInteraction: boolean): boolean => {
  if (!command.cooldown) return false;

  const now = Date.now();
  const commandName = command.name;
  
  let userCooldownSeconds = 0;
  let guildCooldownSeconds = 0;

  if (typeof command.cooldown === "number") {
    userCooldownSeconds = command.cooldown;
  } else if (typeof command.cooldown === "object") {
    userCooldownSeconds = command.cooldown.user || 0;
    guildCooldownSeconds = command.cooldown.guild || 0;
  }

  const userId = isInteraction ? context.user.id : context.author.id;
  const guildId = context.guildId;

    // 1. Check User Cooldown
  if (userCooldownSeconds > 0) {
    const userKey = `${userId}:${commandName}`;
    const userExpiration = client.cooldowns.user.get(userKey);
    if (userExpiration && now < userExpiration) {
      const warnedKey = `user:${userKey}`;
      
      // Only send the message if we haven't warned them yet this cooldown cycle
      if (!warnedUsers.has(warnedKey)) {
        warnedUsers.add(warnedKey);
        setTimeout(() => warnedUsers.delete(warnedKey), userExpiration - now);
        
        const timeLeft = ((userExpiration - now) / 1000).toFixed(1);
        sendError(context, `You are on cooldown! Please wait **${timeLeft}s** before using the \`${commandName}\` command again.`, true).catch(() => {});
      }
      
      return true; // Cooldown active, but command silently dropped to prevent spam
    }
  }

  // 2. Check Guild Cooldown
  if (guildCooldownSeconds > 0 && guildId) {
    const guildKey = `${guildId}:${commandName}`;
    const guildExpiration = client.cooldowns.guild.get(guildKey);
    if (guildExpiration && now < guildExpiration) {
      const warnedKey = `guild:${guildKey}`;
      
      // Only send the message if the server hasn't been warned yet this cooldown cycle
      if (!warnedUsers.has(warnedKey)) {
        warnedUsers.add(warnedKey);
        setTimeout(() => warnedUsers.delete(warnedKey), guildExpiration - now);
        
        const timeLeft = ((guildExpiration - now) / 1000).toFixed(1);
        sendError(context, `This server is on cooldown! Please wait **${timeLeft}s** before anyone can use the \`${commandName}\` command again.`, true).catch(() => {});
      }
      
      return true; // Cooldown active, but command silently dropped to prevent spam
    }
  }

  return false; // No cooldown
};

export const setCooldown = (client: any, context: any, command: any, isInteraction: boolean) => {
  if (!command.cooldown) return;

  const now = Date.now();
  const commandName = command.name;

  let userCooldownSeconds = 0;
  let guildCooldownSeconds = 0;

  if (typeof command.cooldown === "number") {
    userCooldownSeconds = command.cooldown;
  } else if (typeof command.cooldown === "object") {
    userCooldownSeconds = command.cooldown.user || 0;
    guildCooldownSeconds = command.cooldown.guild || 0;
  }

  const userId = isInteraction ? context.user.id : context.author.id;
  const guildId = context.guildId;

  if (userCooldownSeconds > 0) {
    const userKey = `${userId}:${commandName}`;
    client.cooldowns.user.set(userKey, now + (userCooldownSeconds * 1000));
    setTimeout(() => client.cooldowns.user.delete(userKey), userCooldownSeconds * 1000);
  }
  
  if (guildCooldownSeconds > 0 && guildId) {
    const guildKey = `${guildId}:${commandName}`;
    client.cooldowns.guild.set(guildKey, now + (guildCooldownSeconds * 1000));
    setTimeout(() => client.cooldowns.guild.delete(guildKey), guildCooldownSeconds * 1000);
  }
};

export const clearCooldown = (client: any, context: any, command: any, isInteraction: boolean) => {
  if (!command.cooldown) return;
  
  const commandName = command.name;
  const userId = isInteraction ? context.user.id : context.author.id;
  const guildId = context.guildId;

  const userKey = `${userId}:${commandName}`;
  client.cooldowns.user.delete(userKey);
  
  if (guildId) {
    const guildKey = `${guildId}:${commandName}`;
    client.cooldowns.guild.delete(guildKey);
  }
};
