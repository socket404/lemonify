import Lemonify from "../../structures/Client";

export default {
  name: "shardDisconnect",
  run: async (client: Lemonify, event: any, id: number) => {
    if (client.webhookLogger) {
      client.webhookLogger.sendActivityLog("Shard Disconnected", `Shard #${id} has disconnected from Discord.`, "warn", [
        { name: "Reason", value: `${event.reason || "Unknown"}`, inline: true },
        { name: "Code", value: `${event.code || "None"}`, inline: true }
      ]);
    }
  }
};
