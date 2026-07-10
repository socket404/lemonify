import { Collection } from "discord.js";

interface RateLimitOptions {
  limit: number;
  timeWindow: number; // in milliseconds
}

export class RateLimiter {
  private userHits: Collection<string, number[]>;

  constructor() {
    this.userHits = new Collection();
    // Prune stale entries every 5 minutes to prevent memory leaks
    setInterval(() => {
      const now = Date.now();
      this.userHits.forEach((hits, userId) => {
        // Assume maximum time window is 10000ms (10s) across the app
        const validHits = hits.filter(timestamp => now - timestamp < 10000);
        if (validHits.length === 0) {
          this.userHits.delete(userId);
        } else {
          this.userHits.set(userId, validHits);
        }
      });
    }, 5 * 60 * 1000);
  }

  /**
   * Returns true if the user is rate-limited, false otherwise.
   * Cleans up expired hits automatically.
   */
  public isRateLimited(userId: string, options: RateLimitOptions): boolean {
    const now = Date.now();
    
    // Get existing hits for the user, or initialize an empty array
    let hits = this.userHits.get(userId) || [];

    // Filter out hits that are older than the time window
    hits = hits.filter(timestamp => now - timestamp < options.timeWindow);

    // If the number of hits within the window exceeds or equals the limit, they are rate limited
    if (hits.length >= options.limit) {
      this.userHits.set(userId, hits); // Save the cleaned up array
      return true;
    }

    // Otherwise, add the current timestamp and save
    hits.push(now);
    this.userHits.set(userId, hits);

    return false;
  }
}

// Export a singleton instance to be used across the bot
export const globalRateLimiter = new RateLimiter();
