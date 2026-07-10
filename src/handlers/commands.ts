import { readdirSync } from "fs";
import path from "path";
import Lemonify from "../structures/Client";

export default (client: Lemonify) => {
    let count = 0;
    const commandsDir = path.join(__dirname, "..", "commands");
    readdirSync(commandsDir).forEach(dir => {
        const subDir = path.join(commandsDir, dir);
        const commandFiles = readdirSync(subDir).filter(f => f.endsWith('.ts') || f.endsWith('.js'));
        for (const file of commandFiles) {
            const command = require(path.join(subDir, file)).default || require(path.join(subDir, file));
            if (command.name) {
                client.commands.set(command.name, command);
                if (command.aliases && Array.isArray(command.aliases)) {
                    command.aliases.forEach((alias: string) => {
                        client.aliases.set(alias, command.name)
                    })
                }
                count++;
            }
        }
    });
    client.logger.log(`Client Commands Loaded ${count}`, "cmd");
}
