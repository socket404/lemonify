import { Message, Client } from "discord.js";
import { Shoukaku, Connectors } from "shoukaku";
import { Kazagumo, KazagumoPlayer, KazagumoTrack } from "kazagumo";
import { resolveSpotify } from "../utils/music/spotifyResolver";
import { nodes, SpotifyID, SpotifySecret, SearchPlatform } from "../config";
import { Preprocess } from "../utils/UriResolveHelper";
import cheerio from "cheerio";
import { readdirSync } from "fs";
import get from "node-superfetch";
import path from "path";

// Patch KazagumoTrack prototype to expose duration as length for Erela compatibility
Object.defineProperty(KazagumoTrack.prototype, "duration", {
  get() {
    return this ? this.length : undefined;
  },
  configurable: true,
});

// Patch KazagumoTrack prototype to return username on requester toString conversions
Object.defineProperty(KazagumoTrack.prototype, "requester", {
  get() {
    return this ? this._requester : undefined;
  },
  set(val) {
    if (!this) return;
    if (val && typeof val === "object") {
      if (!Object.prototype.hasOwnProperty.call(val, "toString") || val.toString === Object.prototype.toString) {
        Object.defineProperty(val, "toString", {
          value: function() {
            return this.username || this.tag || "Unknown User";
          },
          configurable: true,
          writable: true
        });
      }
      if (typeof val.displayAvatarURL !== "function") {
        Object.defineProperty(val, "displayAvatarURL", {
          value: function() {
            if (this.avatar) {
              return `https://cdn.discordapp.com/avatars/${this.id}/${this.avatar}.${this.avatar.startsWith("a_") ? "gif" : "png"}`;
            }
            const discriminator = Number(this.discriminator || "0");
            const defaultIndex = discriminator > 0 ? (discriminator % 5) : (Number(this.id || "0") >> 22) % 6;
            return `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`;
          },
          configurable: true,
          writable: true
        });
      }
    }
    this._requester = val;
  },
  configurable: true,
});

class LemonifyPlayer extends KazagumoPlayer {
  public nowPlayingMessage: any;
  public lastCardUpdate: number;
  public nextAllowedUpdateAt: number;
  public isUpdating: boolean;
  public pendingUpdate: boolean;
  public lastPositionUpdate: number;
  public idleTimeout: any;
  public idleToken: any;
  public wasPausedByIdle: boolean;

  constructor(...args: any[]) {
    // @ts-ignore
    super(...args);
    this.lastCardUpdate = 0;
    this.nextAllowedUpdateAt = 0;
    this.isUpdating = false;
    this.pendingUpdate = false;
    this.lastPositionUpdate = Date.now();
    this.idleTimeout = null;
    this.idleToken = null;
    this.wasPausedByIdle = false;

    // Define properties on player's queue for compatibility
    Object.defineProperty(this.queue, 'size', {
      get: () => this.queue.length
    });
    Object.defineProperty(this.queue, 'totalSize', {
      get: () => this.queue.length + (this.queue.current ? 1 : 0)
    });

  }

  async previous() {
    const prevTrack = this.queue.previous ? this.queue.previous.shift() : null;
    if (prevTrack) {
      if (this.queue.current) {
        const isDuplicate = this.queue.length > 0 && 
          (this.queue[0].uri === this.queue.current.uri || this.queue[0].title === this.queue.current.title);
        if (!isDuplicate) {
          this.queue.unshift(this.queue.current);
        }
      }
      await this.play(prevTrack);
    }
  }

  // Guild/Channel Compatibility Getters
  // @ts-ignore
  get state(): any {
    return this.voiceId ? "CONNECTED" : "DISCONNECTED";
  }

  set state(value: any) {
    // Suppress override issues during parent constructor initialization
  }

  get voiceChannel() {
    return this.voiceId;
  }

  get textChannel() {
    return this.textId;
  }

  get guild() {
    return this.guildId;
  }

  // @ts-ignore
  connect() {
    return this;
  }

  async stop() {
    this.playing = false;
    return await this.shoukaku.stopTrack();
  }

  get(key: string) {
    return this.data.get(key);
  }

  set(key: string, value: any) {
    this.data.set(key, value);
  }

  // Loop/Repeat Compatibility Getters & Setters
  get trackRepeat() {
    return this.loop === "track";
  }

  get queueRepeat() {
    return this.loop === "queue";
  }

  setTrackRepeat(value: boolean) {
    if (value) this.setLoop("track");
    else this.setLoop("none");
    return this;
  }

  setQueueRepeat(value: boolean) {
    if (value) this.setLoop("queue");
    else this.setLoop("none");
    return this;
  }

  async setNowplayingMessage(message: any) {
    if (this.nowPlayingMessage) {
      await this.nowPlayingMessage.delete().catch(() => {});
    }
    return (this.nowPlayingMessage = message);
  }

  // @ts-ignore
  async search(query: string, requester: any): Promise<any> {
    let q = await Preprocess(query);
    
    if (q.includes("spotify.com/")) {
       console.log("[LemonifyPlayer] Intercepted Spotify URL:", q);
       const spotifyResult = await resolveSpotify(q, this.kazagumo, requester, (this.kazagumo as any).client);
       console.log("[LemonifyPlayer] Spotify Resolver Result:", spotifyResult ? "Success" : "Failed (Returned Null)");
       if (spotifyResult) {
          // Ensure it strictly matches KazagumoSearchResult by passing 'type' as well
          const result = {
             ...spotifyResult,
             type: spotifyResult.loadType === "PLAYLIST_LOADED" ? "PLAYLIST" : "TRACK"
          };
          return result as any;
       } else {
          return {
             type: "SEARCH",
             loadType: "NO_MATCHES",
             tracks: [],
             exception: null
          } as any;
       }
    }
    
    return this.kazagumo.search(q, { requester });
  }
}

class LemonifyManager extends Kazagumo {
  public client: any;
  public getMetaThumbnail: any;

  constructor(client: any) {
    const formattedNodes = nodes.map((node: any) => ({
      name: node.host,
      url: `${node.host}:${node.port}`,
      auth: node.password,
      secure: node.secure
    }));

    super({
      plugins: [],
      defaultSearchEngine: SearchPlatform === "youtube music" ? "youtube_music" : SearchPlatform,
      extends: {
        player: LemonifyPlayer,
      },
      send: (id, payload) => {
        const guild = client.guilds.cache.get(id);
        if (guild) guild.shard.send(payload);
      }
    }, new Connectors.DiscordJS(client), formattedNodes, {
      moveOnDisconnect: true,
      resume: true,
      resumeTimeout: 30,
      reconnectTries: 5,
      reconnectInterval: 5000,
    });

    this.client = client;
    this._loadEvents();

    this.getMetaThumbnail = async (uri: string) => {
      return await (get as any)(uri)
        .then(async (r: any) => {
          const body = await r.text;
          const $ = cheerio.load(body);
          return (
            $("meta[property='twitter:image']")?.attr("content") ??
            $("meta[property='og:image']")?.attr("content") ??
            null
          );
        })
        .catch(() => null);
    };
  }

  // Manager Backward Compatibility API
  get(guildId: string) {
    return this.players.get(guildId);
  }

  create(options: any) {
    const bestNode = this.client.health?.getBestNode();
    return this.createPlayer({
      guildId: options.guild,
      voiceId: options.voiceChannel,
      textId: options.textChannel,
      deaf: options.selfDeafen ?? true,
      mute: options.selfMute ?? false,
      nodeName: bestNode
    });
  }

  init(userId: string) {
    // Shoukaku is initialized automatically, dummy method for compatibility
  }

  updateVoiceState(data: any) {
    // Voice state is updated automatically by Shoukaku/Connectors
  }

  async search(query: string, options: any) {
    // Handle both (query, requester) and (query, options)
    const requester = options && options.requester ? options.requester : options;
    const engine = options && options.engine ? options.engine : undefined;
    let q = await Preprocess(query);
    
    // Pass both requester and engine to Kazagumo
    
    if (q.includes("spotify.com/")) {
       console.log("[LemonifyManager] Intercepted Spotify URL:", q);
       const spotifyResult = await resolveSpotify(q, this, requester, this.client);
       console.log("[LemonifyManager] Spotify Resolver Result:", spotifyResult ? "Success" : "Failed (Returned Null)");
       if (spotifyResult) {
          const result = {
             ...spotifyResult,
             type: spotifyResult.loadType === "PLAYLIST_LOADED" ? "PLAYLIST" : "TRACK"
          };
          return result as any;
       } else {
          return {
             type: "SEARCH",
             loadType: "NO_MATCHES",
             tracks: [],
             exception: null
          } as any;
       }
    }
    
    const res = await super.search(q, { requester, engine }) as any;
    
    // Map loadType to old Erela format for compatibility
    if (res) {
      const type = res.type || res.loadType;
      if (type === "TRACK") res.loadType = "TRACK_LOADED";
      else if (type === "PLAYLIST") res.loadType = "PLAYLIST_LOADED";
      else if (type === "SEARCH") res.loadType = "SEARCH_RESULT";
      else if (type === "EMPTY") res.loadType = "NO_MATCHES";
      else if (type === "ERROR") res.loadType = "LOAD_FAILED";
      else if (!res.loadType) res.loadType = type;

      // Ensure Erela.js playlist compatibility
      if (res.loadType === "PLAYLIST_LOADED" && !res.playlist && res.playlistName) {
        res.playlist = {
          name: res.playlistName,
          duration: res.tracks.reduce((acc: number, track: any) => acc + (track.duration || track.length || 0), 0)
        };
      }
    }
    return res;
  }

  _loadEvents() {
    let count = 0;
    const eventsDir = path.join(__dirname, "..", "events", "Lavalink");
    readdirSync(eventsDir)
      .filter((file) => file.endsWith(".ts") || file.endsWith(".js"))
      .forEach((file) => {
        const eventFile = require(path.join(eventsDir, file));
        const event = eventFile.default || eventFile;
        let eventName = file.split(".")[0];
        let mappedEventName = eventName;
        if (eventName === "trackStart") mappedEventName = "playerStart";
        else if (eventName === "trackEnd") mappedEventName = "playerEnd";
        else if (eventName === "queueEnd") mappedEventName = "playerEmpty";
        else if (eventName === "playerDestroy") mappedEventName = "playerDestroy";
        else if (eventName === "playerMove") mappedEventName = "playerMoved";

        if (eventName === "nodeConnect") {
          this.shoukaku.on("ready", event.bind(null, this.client));
        } else if (eventName === "nodeError") {
          this.shoukaku.on("error", event.bind(null, this.client));
        } else if (eventName === "nodeDisconnect") {
          this.shoukaku.on("close", event.bind(null, this.client));
          this.shoukaku.on("disconnect", event.bind(null, this.client));
        } else if (eventName === "nodeReconnect") {
          this.shoukaku.on("reconnecting", event.bind(null, this.client));
        } else if (eventName === "nodeCreate") {
          // Shoukaku doesn't emit nodeCreate
        } else {
          this.on(mappedEventName as any, event.bind(null, this.client));
        }
        count++;
      });
    this.client.logger.log(`Loading Events Lavalink ${count}`, "event");
  }
}

export default LemonifyManager;
