import Lemonify from "../../structures/Client";

export default {
  name: "shardResume",
  run: async (client: Lemonify, id: number, replayedEvents: number) => {
    if (client.webhookLogger) {
      client.webhookLogger.sendActivityLog("Shard Resumed", `Shard #${id} has successfully resumed its connection and replayed ${replayedEvents} events.`, "ok");
    }
  }
};
