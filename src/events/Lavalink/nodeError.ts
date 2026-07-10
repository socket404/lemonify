import Lemonify from "../../structures/Client";
import { logError } from "../../utils/errorLogger";

export default async (client: Lemonify, node: any, error: any) => {
  const nodeName = typeof node === 'string' ? node : (node.name || node.options?.identifier || "Lavalink Node");
  await logError(client, error, `Node "${nodeName}" encountered an error`, "Lavalink Error");
};
