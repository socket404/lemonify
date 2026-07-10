/**
 * Helper file for creating unified V2 Container messages.
 * Completely replaces EmbedBuilder usage for user-facing commands.
 */

function getUsername(context: any): string {
    return context.author ? context.author.username : (context.user ? context.user.username : "User");
}

function createContainer(contentBlock: any, username: string) {
    return {
        type: 17, // ActionRow / Form Components
        components: [
            contentBlock,
            {
                type: 14, // Divider line
                divider: true
            },
            {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${username}`
            }
        ]
    };
}

async function sendResponse(context: any, payload: any, ephemeral: boolean) {
    // Add ephemeral flag if needed
    if (ephemeral) payload.flags = 32768;
    else payload.flags = 32768; // V2 containers generally need the 32768 flag anyway to render properly

    if (context.author) {
        // Prefix command context
        const reply = await context.reply(payload).catch(() => null);
        if (reply) {
            setTimeout(() => reply.delete().catch(() => {}), 5000);
        }
        return reply;
    } else if (context.deferred || context.replied) {
        // Slash command context
        return await context.editReply({ components: payload.components }).catch(() => null);
    } else if (typeof context.reply === 'function') {
        return await context.reply(payload).catch(() => null);
    } else if (context.channel && typeof context.channel.send === 'function') {
        // Fallback for objects that just wrap a channel
        const reply = await context.channel.send(payload).catch(() => null);
        if (reply) {
            setTimeout(() => reply.delete().catch(() => {}), 5000);
        }
        return reply;
    } else if (typeof context.send === 'function') {
        // Fallback for pure TextChannel objects
        const reply = await context.send(payload).catch(() => null);
        if (reply) {
            setTimeout(() => reply.delete().catch(() => {}), 5000);
        }
        return reply;
    }
    return null;
}

/**
 * Sends a structured, professional error message layout.
 */
export async function sendError(context: any, description: string, ephemeral = true) {
    const client = context.client;
    const rcross = client.emoji ? client.emoji.redcross : "❌";
    
    const contentBlock = {
        type: 10,
        content: `${rcross} | ${description}`
    };

    const container = createContainer(contentBlock, getUsername(context));
    return sendResponse(context, { components: [container] }, ephemeral);
}

/**
 * Sends a structured, professional success message layout and handles emoji reactions.
 */
export async function sendSuccess(context: any, description: string, emojiKey: string, ephemeral = true) {
    const client = context.client;
    const emojiStr = (client.emoji && client.emoji[emojiKey]) ? client.emoji[emojiKey] : "✅";
    
    const contentBlock = {
        type: 10,
        content: `${emojiStr} | ${description}`
    };

    if (context.author) {
        // Prefix command context - React to the user's message
        const emojiId = emojiStr.match(/:(\d+)>/)?.[1];
        if (emojiId) {
            context.react(emojiId).catch(() => {});
        }
    }

    const container = createContainer(contentBlock, getUsername(context));
    return sendResponse(context, { components: [container] }, ephemeral);
}

/**
 * Sends a structured, professional info message layout.
 */
export async function sendInfo(context: any, description: string, ephemeral = true) {
    const client = context.client;
    const infoEmoji = client.emoji ? client.emoji.info : "ℹ️";
    
    const contentBlock = {
        type: 10,
        content: `### ${infoEmoji} Information\n${description}`
    };

    const container = createContainer(contentBlock, getUsername(context));
    return sendResponse(context, { components: [container] }, ephemeral);
}
