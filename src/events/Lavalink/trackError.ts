import { EmbedBuilder, TextChannel } from "discord.js";
import { logError } from "../../utils/errorLogger";
import Lemonify from "../../structures/Client";
import { KazagumoPlayer, KazagumoTrack } from "kazagumo";
import { safeDestroy } from "../../utils/functions";

export default async (client: Lemonify, player: KazagumoPlayer, track: KazagumoTrack, payload: any) => {
    console.error(payload.error || payload);

    const channelId = player.textId;
    const channel = channelId ? client.channels.cache.get(channelId) as TextChannel : null;
    const thing = new EmbedBuilder()
        .setColor("Red")
        .setDescription("❌ Error when loading song! Track error occurred");
        
    if (channel && channel.isTextBased()) {
        channel.send({embeds: [thing]}).then(msg => { setTimeout(() => { msg.delete().catch(() => {}) }, 5000) });
    }
    await logError(client, payload.error || payload, `Track Error in ${player.guildId}`, "Lavalink Error");
    if (!player.voiceId) await safeDestroy(client, player);
};
