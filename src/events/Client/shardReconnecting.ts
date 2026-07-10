import Lemonify from "../../structures/Client";

export default {
  name: "shardReconnecting",
  run: async (client: Lemonify, id: number) => {
    if (client.webhookLogger) {
      client.webhookLogger.sendActivityLog("Shard Reconnecting", `Shard #${id} is attempting to reconnect to Discord.`, "warn");
    }
  }
};
