import { Collection } from "discord.js";
import { prisma } from "../../db";
import { logError } from "../errorLogger";

export class CacheManager {
  public prefixCache: Collection<string, string>;

  public twentyFourSevenCache: Collection<string, any>;
  public blacklistCache: Collection<string, any>;
  public noPrefixCache: Collection<string, boolean>;

  constructor() {
    this.prefixCache = new Collection();

    this.twentyFourSevenCache = new Collection();
    this.blacklistCache = new Collection();
    this.noPrefixCache = new Collection();
  }

  // --- Prefix Cache ---
  async getPrefix(guildId: string, defaultPrefix: string): Promise<string> {
    if (this.prefixCache.has(guildId)) {
      return this.prefixCache.get(guildId) || defaultPrefix;
    }
    try {
      const data = await prisma.prefix.findUnique({ where: { guildId } });
      const prefix = data?.prefix || defaultPrefix;
      this.prefixCache.set(guildId, prefix);
      return prefix;
    } catch (e) {
      await logError((global as any).client, e, "CacheManager [Prefix] Error", "Database Error");
      return defaultPrefix;
    }
  }

  setPrefix(guildId: string, prefix: string) {
    this.prefixCache.set(guildId, prefix);
  }

  deletePrefix(guildId: string) {
    this.prefixCache.delete(guildId);
  }

  // --- 24/7 Cache ---
  async get247(guildId: string): Promise<any> {
    if (this.twentyFourSevenCache.has(guildId)) {
      return this.twentyFourSevenCache.get(guildId);
    }
    try {
      const data = await prisma.twentyFourSeven.findUnique({ where: { guildId } });
      if (data) {
        this.twentyFourSevenCache.set(guildId, data);
        return data;
      }
      return null;
    } catch (e) {
      await logError((global as any).client, e, "CacheManager [247] Error", "Database Error");
      return null;
    }
  }

  set247(guildId: string, data: any) {
    this.twentyFourSevenCache.set(guildId, data);
  }

  delete247(guildId: string) {
    this.twentyFourSevenCache.delete(guildId);
  }


  // --- Blacklist Cache ---
  async getBlacklist(userId: string): Promise<any> {
    if (this.blacklistCache.has(userId)) {
      return this.blacklistCache.get(userId);
    }
    try {
      const data = await prisma.blacklist.findUnique({ where: { userId } });
      this.blacklistCache.set(userId, data || null);
      return data;
    } catch (e) {
      await logError((global as any).client, e, "CacheManager [Blacklist] Error", "Database Error");
      return null;
    }
  }

  setBlacklist(userId: string, data: any) {
    this.blacklistCache.set(userId, data);
  }

  deleteBlacklist(userId: string) {
    this.blacklistCache.delete(userId);
  }

  // --- NoPrefix Cache ---
  async getNoPrefix(userId: string, dbWrapper: any): Promise<boolean> {
    if (this.noPrefixCache.has(userId)) {
      return this.noPrefixCache.get(userId) || false;
    }
    try {
      const data = await dbWrapper.get(`noprefix_${userId}`);
      const isNoPrefix = !!data;
      this.noPrefixCache.set(userId, isNoPrefix);
      return isNoPrefix;
    } catch (e) {
      await logError((global as any).client, e, "CacheManager [NoPrefix] Error", "Database Error");
      return false;
    }
  }

  setNoPrefix(userId: string, value: boolean) {
    this.noPrefixCache.set(userId, value);
  }
}
