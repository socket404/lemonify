import { prisma } from "../db";
import { logError } from "../utils/errorLogger";
import Lemonify from "./Client";
import os from "os";

export interface NodeHealth {
  name: string;
  connected: boolean;
  ping: number;
  cpuLoad: number;
  memoryUsage: number;
  consecutiveFailures: number;
  isDegraded: boolean;
  degradedAt?: number;
  priority: number;
}

export class HealthManager {
  private client: Lemonify;
  public nodeHealth: Map<string, NodeHealth>;
  public databaseConnected: boolean;
  public redisConnected: boolean;
  public startTime: number;

  // Command & Music Metrics
  public commandsExecuted: number = 0;
  public commandsFailed: number = 0;
  public tracksPlayed: number = 0;
  public tracksSkipped: number = 0;
  public trackErrors: number = 0;

  constructor(client: Lemonify) {
    this.client = client;
    this.nodeHealth = new Map();
    this.databaseConnected = false;
    this.redisConnected = false;
    this.startTime = Date.now();

    // Initialize node health objects
    const { nodes } = require("../config");
    for (const node of nodes) {
      this.nodeHealth.set(node.name, {
        name: node.name,
        connected: false,
        ping: -1,
        cpuLoad: 0,
        memoryUsage: 0,
        consecutiveFailures: 0,
        isDegraded: false,
        priority: node.priority || 99
      });
    }

    this.startMonitoring();
  }

  private startMonitoring() {
    setInterval(() => this.checkDatabase(), 30000); // 30s
    setInterval(() => this.checkNodes(), 15000); // 15s
    // Check initially
    this.checkDatabase();
  }

  private async checkDatabase() {
    try {
      await prisma.$queryRaw`SELECT 1`;
      this.databaseConnected = true;
    } catch (error) {
      if (this.databaseConnected) {
        if (this.client.webhookLogger) {
          this.client.webhookLogger.sendHealthLog("Database Disconnected", "Failed to query the database. The connection might be dead.", "critical", [
            { name: "Error", value: `\`${String(error).slice(0, 500)}\``, inline: false }
          ]);
        }
      }
      this.databaseConnected = false;
      await logError(this.client, error, "HealthManager Database Ping Failed", "Database Error");
    }
  }

  private checkNodes() {
    if (!this.client.manager || !this.client.manager.shoukaku) return;

    for (const [nodeName, nodeObj] of this.client.manager.shoukaku.nodes) {
      const health = this.nodeHealth.get(nodeName);
      if (!health) continue;

      health.connected = nodeObj.state === 2; // CONNECTED
      
      if (health.connected) {
        const stats = nodeObj.stats;
        health.ping = (nodeObj as any).ping || -1;
        health.cpuLoad = stats ? (stats.cpu.lavalinkLoad || 0) * 100 : 0;
        health.memoryUsage = stats ? stats.memory.used : 0;

        // Flap Prevention & Degradation Logic
        const isCurrentlyBad = health.ping > 500 || health.cpuLoad > 90;
        
        if (isCurrentlyBad) {
          health.consecutiveFailures++;
          if (health.consecutiveFailures >= 10 && !health.isDegraded) {
            health.isDegraded = true;
            health.degradedAt = Date.now();
            if (this.client.webhookLogger) {
              this.client.webhookLogger.sendHealthLog("Node Degraded", `Lavalink Node **${nodeName}** is experiencing severe issues and has been marked as degraded.`, "warn", [
                { name: "Ping", value: `${health.ping}ms`, inline: true },
                { name: "CPU Load", value: `${health.cpuLoad.toFixed(1)}%`, inline: true }
              ]);
            }
            this.client.logger.log(`[HealthManager] Node ${nodeName} degraded (Ping: ${health.ping}ms, CPU: ${health.cpuLoad.toFixed(1)}%)`, "warn");
          }
        } else {
          health.consecutiveFailures = 0;
          
          // Recovery Cooldown: 60 seconds
          if (health.isDegraded && health.degradedAt && Date.now() - health.degradedAt > 60000) {
            health.isDegraded = false;
            health.degradedAt = undefined;
            if (this.client.webhookLogger) {
              this.client.webhookLogger.sendHealthLog("Node Stabilized", `Lavalink Node **${nodeName}** has stabilized and is accepting new connections again.`, "ok");
            }
            this.client.logger.log(`[HealthManager] Node ${nodeName} recovered and stabilized.`, "ready");
          }
        }
      } else {
        health.ping = -1;
        health.cpuLoad = 0;
        health.consecutiveFailures = 10;
        health.isDegraded = true;
      }
    }
  }

  public getBestNode(): string | undefined {
    // Priority: Lowest priority number, connected, not degraded
    const availableNodes = Array.from(this.nodeHealth.values())
      .filter(n => n.connected && !n.isDegraded)
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.cpuLoad - b.cpuLoad; // Tie-breaker
      });

    if (availableNodes.length > 0) {
      return availableNodes[0].name;
    }

    // Fallback if all are degraded but connected
    const fallbackNodes = Array.from(this.nodeHealth.values())
      .filter(n => n.connected)
      .sort((a, b) => a.priority - b.priority);
      
    if (fallbackNodes.length > 0) return fallbackNodes[0].name;
    
    return undefined;
  }

  public getSystemMetrics() {
    return {
      system: {
        uptime: Date.now() - this.startTime,
        cpuLoad: os.loadavg()[0],
        memoryUsed: process.memoryUsage().rss,
      },
      services: {
        dbStatus: this.databaseConnected,
        redisStatus: this.redisConnected,
      },
      music: {
        activePlayers: Array.from(this.client.manager.players.values()).filter(p => (p as any).state === "CONNECTED").length,
        tracksPlayed: this.tracksPlayed,
        tracksSkipped: this.tracksSkipped,
        trackErrors: this.trackErrors,
      },
      commands: {
        executed: this.commandsExecuted,
        failed: this.commandsFailed,
      },
      nodes: Array.from(this.nodeHealth.values())
    };
  }
}
