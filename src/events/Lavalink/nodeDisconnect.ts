import Lemonify from "../../structures/Client";

export default async (client: Lemonify, node: any, reason: any) => {
  const nodeName = typeof node === 'string' ? node : (node.name || node.options?.identifier || "Lavalink Node");
  client.logger.log(`Node "${nodeName}" disconnected because ${reason}.`, "warn");
};




