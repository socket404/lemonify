import dotenv from "dotenv";
dotenv.config();

export const token = process.env.TOKEN || "";
export const clientID = process.env.CLIENT_ID || "";
export const prefix = process.env.PREFIX || "?";
export const ownerID = (process.env.OWNER_IDS || "").split(",");
export const SpotifyID = process.env.SPOTIFY_ID || "";
export const SpotifySecret = process.env.SPOTIFY_SECRET || "";
export const embedColor = (process.env.EMBED_COLOR || "#030303").trim();
export const topggToken = process.env.TOPGG_TOKEN || "";


export const SearchPlatform = process.env.SEARCH_PLATFORM || "";
export const AggregatedSearchOrder = process.env.AGGREGATED_SEARCH_ORDER || "";

export const links = {
    img: process.env.LINK_IMG || "",
    support: process.env.LINK_SUPPORT || "",
    invite: process.env.LINK_INVITE || "",
    website: process.env.LINK_WEBSITE || "",
};

export const Webhooks = {
    guild_logs: process.env.WEBHOOK_GUILD_LOGS || "",
    voice_logs: process.env.WEBHOOK_VOICE_LOGS || "",
    bug_logs: process.env.WEBHOOK_BUG_LOGS || "",
    error_logs: process.env.WEBHOOK_ERROR_LOGS || "",
    security_logs: process.env.WEBHOOK_SECURITY_LOGS || "",
    health_logs: process.env.WEBHOOK_HEALTH_LOGS || "",
    command_logs: process.env.WEBHOOK_COMMAND_LOGS || "",
    music_logs: process.env.WEBHOOK_MUSIC_LOGS || "",
    config_logs: process.env.WEBHOOK_CONFIG_LOGS || "",
    activity_logs: process.env.WEBHOOK_ACTIVITY_LOGS || "",
    moderation_logs: process.env.WEBHOOK_MODERATION_LOGS || "",
};

function parseBoolean(value: any) {
    if (typeof (value) === 'string') {
        value = value.trim().toLowerCase();
    }
    switch (value) {
        case true:
        case "true":
            return true;
        default:
            return false;
    }
}

export const nodes = [
    {
        name: process.env.NODE1_NAME,
        host: process.env.NODE1_HOST,
        port: parseInt(process.env.NODE1_PORT),
        password: process.env.NODE1_PASSWORD,
        secure: parseBoolean(process.env.NODE1_SECURE),
        priority: 1
    },
    {
        name: process.env.NODE2_NAME,
        host: process.env.NODE2_HOST,
        port: parseInt(process.env.NODE2_PORT),
        password: process.env.NODE2_PASSWORD,
        secure: parseBoolean(process.env.NODE2_SECURE),
        priority: 2
    }
].filter(node => node.host);

export default {
    token,
    clientID,
    prefix,
    ownerID,
    SpotifyID,
    SpotifySecret,
    embedColor,
    topggToken,

    SearchPlatform,
    AggregatedSearchOrder,
    links,
    Webhooks,
    nodes
};
