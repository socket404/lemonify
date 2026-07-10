import { readdirSync } from "fs";
import path from "path";
import Lemonify from "../structures/Client";

export default (client: Lemonify) => {
    let count = 0;
    const eventsDir = path.join(__dirname, "..", "events", "Client");
    readdirSync(eventsDir)
        .filter(f => f.endsWith('.ts') || f.endsWith('.js'))
        .forEach(file => {
            const eventFile = require(path.join(eventsDir, file));
            const event = eventFile.default || eventFile;
            
            client.events.set(event.name, event);
            
            client.on(event.name, (...args: any[]) => {
                const currentEvent = client.events.get(event.name);
                if (currentEvent && typeof currentEvent.run === 'function') {
                    currentEvent.run(client, ...args);
                }
            });
            count++;
        });
    client.logger.log(`Client Events Loaded ${count}`, "event");
}
