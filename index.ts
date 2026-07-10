import Lemonify from "./src/structures/Client";
import { Api } from "@top-gg/sdk";
import http from "http";
import config from "./src/config";
import { prisma, dbWrapper } from "./src/db";

const client = new Lemonify();

client.connect();

if (config.topggToken) {
  client.topgg = new Api(config.topggToken);
}

// Assign the Redis key-value wrapper to client.db
client.db = dbWrapper;


const port = process.env.PORT || 3000;
http.createServer((req, res) => res.end("Bot is Online")).listen(port, () => {
  console.log(`[HTTP] Server listening on port ${port}`);
});

export default client;
