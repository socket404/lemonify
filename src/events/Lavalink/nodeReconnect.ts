import Lemonify from "../../structures/Client";

export default async (client: Lemonify, node: any) => {
  const nodeName = typeof node === 'string' ? node : (node.name || node.options?.identifier || "Lavalink Node");
  client.logger.log(`Node "${nodeName}" reconnected.`, "log");
};




