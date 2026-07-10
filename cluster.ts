import { ShardingManager } from "discord.js";
import { token } from "./src/config";

import path from "path";

const isTS = __filename.endsWith(".ts");
const mainFile = isTS ? "./index.ts" : path.join(__dirname, "index.js");
const execArgv = isTS ? ["-r", "ts-node/register"] : [];

const manager = new ShardingManager(mainFile, {
  respawn: true,
  token: token,
  totalShards: 1,
  shardList: "auto",
  execArgv: execArgv
});

manager
  .spawn({ amount: manager.totalShards, delay: null, timeout: -1 })
  .then((shards) => {
    console.log(`[CLIENT] ${shards.size} shard(s) spawned.`);
  })
  .catch((err) => {
    console.log("[CLIENT] An error has occurred :", err);
  });

manager.on("shardCreate", (shard) => {
  shard.on("ready", () => {
    console.log(`[CLIENT] Shard ${shard.id} connected to Discord's Gateway.`);
  });
});
