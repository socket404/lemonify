import fs from "fs";
import path from "path";

export function setupHotReload(client: any) {
  const commandsPath = path.join(process.cwd(), "src", "commands");
  
  if (!fs.existsSync(commandsPath)) return;

  let timeout: NodeJS.Timeout | null = null;

  fs.watch(commandsPath, { recursive: true }, (eventType, filename) => {
    if (!filename || !filename.endsWith(".ts")) return;

    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      try {
        const fullPath = path.join(commandsPath, filename);
        if (!fs.existsSync(fullPath)) return; 

        const resolved = require.resolve(fullPath);
        delete require.cache[resolved];

        const newCommandModule = require(fullPath);
        const newCommand = newCommandModule.default || newCommandModule;

        if (newCommand && newCommand.name) {
          client.commands.set(newCommand.name, newCommand);
          if (client.slashCommands && client.slashCommands.has(newCommand.name)) {
            client.slashCommands.set(newCommand.name, newCommand);
          }
          client.logger.log(`[Auto-Reload] Successfully hot-reloaded command: ${newCommand.name}`, "ready");
        }
      } catch (error: any) {
        client.logger.log(`[Auto-Reload] Error reloading ${filename}: ${error.message}`, "error");
      }
    }, 150);
  });
}
