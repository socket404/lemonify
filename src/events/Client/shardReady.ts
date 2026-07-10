import Lemonify from "../../structures/Client";

export default {
  name: "shardReady",
  run: async (client: Lemonify, id: number, unavailableGuilds: Set<string> | undefined) => {
    if (client.webhookLogger) {
      client.webhookLogger.sendActivityLog("Shard Connected", `Shard #${id} has successfully connected to Discord.`, "ok");
    }
  }
};
