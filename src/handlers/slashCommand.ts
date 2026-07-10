import { readdirSync } from "fs";
import path from "path";
import { PermissionsBitField, Routes } from "discord.js";
import { REST } from "@discordjs/rest";
import Lemonify from "../structures/Client";

export default (client: Lemonify) => {
  const dataMap = new Map<string, any>();
  
  const processDirectory = (baseDir: string, isUnified: boolean) => {
    readdirSync(baseDir).forEach((dir) => {
      const subDir = path.join(baseDir, dir);
      const commandFiles = readdirSync(subDir).filter(
        (files) => files.endsWith(".ts") || files.endsWith(".js")
      );

      for (const file of commandFiles) {
        const cmd = require(path.join(subDir, file)).default || require(path.join(subDir, file));

        if (!cmd.name) continue;
        
        // If we are reading the Unified commands directory, it MUST have a 'run' property to be a slash command
        if (isUnified && typeof cmd.run !== 'function') continue;
        
        if (!cmd.description) {
          console.error(`slashCommandDescriptionError: ${file.split(".")[0]} command description is required.`);
          continue;
        }

        client.slashCommands.set(cmd.name, cmd);

        dataMap.set(cmd.name, {
          name: cmd.name,
          description: cmd.description,
          type: cmd.type,
          options: cmd.options ? cmd.options : null,
          default_member_permissions: cmd.default_member_permissions
            ? PermissionsBitField.resolve(
                cmd.default_member_permissions
              ).toString()
            : null,
        });
      }
    });
  };

  const unifiedCommandsDir = path.join(__dirname, "..", "commands");
  
  if (require("fs").existsSync(unifiedCommandsDir)) {
      processDirectory(unifiedCommandsDir, true);
  }

  const data = Array.from(dataMap.values());
  const count = data.length;
  client.logger.log(`Client SlashCommands Command (/) Loaded: ${count}`, "cmd");
  const rest = new REST({ version: "10" }).setToken(client.config.token);
  (async () => {
    try {
      client.logger.log("Started refreshing application (/) commands.", "cmd");
      await rest.put(Routes.applicationCommands(client.config.clientID), {
        body: data,
      });
      client.logger.log(
        "Successfully reloaded application (/) commands.",
        "cmd"
      );
    } catch (error) {
      console.error(error);
    }
  })();
};
