import Lemonify from "../../structures/Client";

export default async (client: Lemonify, node: any) => {
  const nodeName = typeof node === 'string' ? node : (node.name || node.options?.identifier || "Lavalink Node");
  client.logger.log(`Node "${nodeName}" connected.`, "ready");
  client.logger.log(`Lemonify is fully ready and connected to Lavalink nodes!`, "ready");

  // 247 Connection
  await client.twentyFourSevenManager.reconnectAll();
};
