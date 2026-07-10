import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";

// Instantiate PrismaClient
export const prisma = new PrismaClient();

// Instantiate Redis Client using REDIS_URL from process.env, defaulting to localhost
export const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379");

// For key-value compatibility layer with quickmongo client.db
export class RedisDatabaseWrapper {
  private redisClient: Redis;
  private hashKey: string;

  constructor(redisClient: Redis, hashKey: string = "lemonify:db") {
    this.redisClient = redisClient;
    this.hashKey = hashKey;
  }

  async get(key: string): Promise<any> {
    const val = await this.redisClient.hget(this.hashKey, key);
    if (!val) return null;
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }

  async set(key: string, value: any): Promise<void> {
    await this.redisClient.hset(this.hashKey, key, JSON.stringify(value));
  }

  async delete(key: string): Promise<number> {
    return await this.redisClient.hdel(this.hashKey, key);
  }

  async all(): Promise<Record<string, any>> {
    const data = await this.redisClient.hgetall(this.hashKey);
    const parsed: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      try {
        parsed[k] = JSON.parse(v as string);
      } catch {
        parsed[k] = v;
      }
    }
    return parsed;
  }
}

export const dbWrapper = new RedisDatabaseWrapper(redis);
