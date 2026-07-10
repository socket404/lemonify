import leaveCmd from "./leave";

export default {
  ...leaveCmd,
  name: "disconnect",
    cooldown: { user: 3, guild: 0 },
  description: "Disconnects the bot from your voice channel.",
};
