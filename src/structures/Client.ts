import { Client, Collection, GatewayIntentBits, Partials } from "discord.js";
import LemonifyManager from "./LemonifyManager";
import { TwentyFourSevenManager } from "./TwentyFourSevenManager";
import { DisconnectReason } from "./DisconnectReason";

import config from "../config";
import logger from "../utils/logger";
import emojis from "../utils/emojis.json";
import { CacheManager } from "../utils/database/cacheManager";
import { HealthManager } from "./HealthManager";
import { WebhookLogger } from "../utils/WebhookLogger";
import { setupHotReload } from "../utils/hotReload";

class Lemonify extends Client {
  public commands: Collection<string, any>;
  public slashCommands: Collection<string, any>;
  public events: Collection<string, any>;
  public config: any;
  public owner: any;
  public prefix: any;
  public embedColor: any;
  public aliases: Collection<string, any>;
  public logger: any;
  public emoji: any;
  public manager: LemonifyManager;
  public twentyFourSevenManager: TwentyFourSevenManager;

  public disconnectReasons: Map<string, DisconnectReason>;
  public reconnectAttempts: Map<string, { count: number; timestamp: number }>;
  public topgg?: any;
  public db?: any;
  public cooldowns: {
    user: Map<string, number>;
    guild: Map<string, number>;
  };
  public cacheManager: CacheManager;
  public health: HealthManager;
  public webhookLogger: WebhookLogger;
  public readyForCommands: boolean = false;
  public maintenance: { enabled: boolean; reason: string; enabledBy?: string; enabledAt?: number } = { enabled: false, reason: "" };

  constructor() {
    super({
      failIfNotExists: true,
      allowedMentions: {
        parse: ["everyone", "roles", "users"],
      },
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildInvites,
      ],
      partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember,
      ],
    });

    this.commands = new Collection();
    this.slashCommands = new Collection();
    this.events = new Collection();
    this.config = config;
    this.owner = this.config.ownerID;
    this.prefix = this.config.prefix;
    this.embedColor = this.config.embedColor;
    this.aliases = new Collection();
    this.logger = logger;
    this.emoji = emojis;
    this.disconnectReasons = new Map();
    this.reconnectAttempts = new Map();
    this.cooldowns = {
      user: new Map(),
      guild: new Map()
    };
    if (!this.token) this.token = this.config.token;
    this.manager = new LemonifyManager(this);
    this.cacheManager = new CacheManager();
    this.twentyFourSevenManager = new TwentyFourSevenManager(this);

    this.health = new HealthManager(this);
    this.webhookLogger = new WebhookLogger(this);

    // Graceful Shutdown Handlers
    const handleShutdown = async () => {
      this.logger.log("Received kill signal, shutting down gracefully...", "warn");
      try {
        const { prisma } = require("../db");
        await prisma.$disconnect();
      } catch(e) {}
      process.exit(0);
    };
    process.on("SIGINT", handleShutdown);
    process.on("SIGTERM", handleShutdown);

    // @ts-ignore
    this.rest.on("rateLimited", (info: any) => {
      this.logger.log(`Rate limited on ${info.route} (Timeout: ${info.timeToReset}ms)`, "warn");
    });

    ["commands", "slashCommand", "events", "errorHandler"].forEach((handler) => {
      const handlerModule = require(`../handlers/${handler}`);
      const handlerFunction = handlerModule.default || handlerModule;
      handlerFunction(this);
    });

    // Initialize Auto Hot Reload for Commands
    setupHotReload(this);
  }
  connect() {
    return super.login(this.token);
  }
}

export default Lemonify;
