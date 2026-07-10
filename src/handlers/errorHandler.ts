import chalk from "chalk";
import Lemonify from "../structures/Client";
import { logError } from "../utils/errorLogger";

export default async (client: Lemonify) => {
    process.on("beforeExit", (code) => {
        client.logger.log(`Process beforeExit with code: ${code}`, "warn");
        if (client.webhookLogger) {
            client.webhookLogger.sendActivityLog("Bot Shutdown / Restarting", `The Node.js process is exiting with code \`${code}\`.`, "warn");
        }
    });
    process.on("exit", (error) => {
        client.logger.log(`Process exit with code/error: ${error}`, "error");
        if (client.webhookLogger) {
            client.webhookLogger.sendActivityLog("Process Exited", `The Node.js process has formally exited: \`${error}\`.`, "warn");
        }
    });
    process.on("unhandledRejection", async (reason: any) => {
        await logError(client, reason, "Unhandled Rejection");
    });
    process.on("rejectionHandled", (promise) => {
        client.logger.log(`Rejection handled: ${promise}`, "warn");
    });
    process.on("uncaughtException", async (err, origin) => {
        await logError(client, err, `Uncaught Exception (${origin})`);
    });
    process.on("uncaughtExceptionMonitor", async (err, origin) => {
        await logError(client, err, `Uncaught Exception Monitor (${origin})`);
    });
    process.on("warning", (warning) => {
        client.logger.log(`Warning: ${warning.message || warning}`, "warn");
    });

    client.logger.log(chalk.blue(`Loaded ErrorHandler (AntiCrash)`));
};

