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
http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      uptime: process.uptime(),
      memory: process.memoryUsage().rss / 1024 / 1024
    }));
  } else {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Lemonify is Online!");
  }
}).listen(port, () => {
  console.log(`[HTTP] Server listening on port ${port}`);
});

export default client;
