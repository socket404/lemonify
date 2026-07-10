import { ComponentType } from "discord.js";

/**
 * Handles generic pagination using V2 UI Containers.
 * @param ctx The command context (Message or Interaction)
 * @param generatePage A function that takes a `page` number and returns the V2 Container payload
 * @param totalPages The total number of pages
 * @param authorId The ID of the user who initiated the command
 * @param timeout The inactivity timeout in milliseconds (default: 60000)
 */
export async function buildPagination(
  ctx: any,
  generatePage: (page: number) => any,
  totalPages: number,
  authorId: string,
  timeout = 60000
) {
  let currentPage = 0;
  
  // 1. Generate the initial payload
  const initialPayload = generatePage(currentPage);
  if (!initialPayload.flags) initialPayload.flags = 32768; // V2 Container Requirement

  let replyMessage;
  if (ctx.author) { // Prefix
    replyMessage = await ctx.reply(initialPayload);
  } else { // Slash Command
    if (ctx.deferred || ctx.replied) {
       replyMessage = await ctx.editReply(initialPayload);
    } else {
       const res = await ctx.reply(initialPayload);
       replyMessage = await ctx.fetchReply();
    }
  }

  if (!replyMessage) return;

  // 2. Set up the collector
  const collector = replyMessage.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: timeout
  });

  collector.on("collect", async (btnInteraction: any) => {
    if (btnInteraction.user.id !== authorId) {
      return btnInteraction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `❌ | This menu is not for you.`
              }
            ]
          }
        ],
        flags: 32768 | 64
      }).catch(() => {});
    }

    const customId = btnInteraction.customId;

    if (customId.endsWith("_first")) {
      currentPage = 0;
    } else if (customId.endsWith("_prev") || customId.endsWith("_previous")) {
      currentPage = currentPage > 0 ? --currentPage : totalPages - 1;
    } else if (customId.endsWith("_next")) {
      currentPage = currentPage + 1 < totalPages ? ++currentPage : 0;
    } else if (customId.endsWith("_last")) {
      currentPage = totalPages - 1;
    } else if (customId.endsWith("_stop")) {
      collector.stop("clicked");
      return;
    }

    const updatedPayload = generatePage(currentPage);
    await btnInteraction.update({ components: updatedPayload.components }).catch(() => {});
  });

  collector.on("end", async () => {
    if (ctx.author) {
       replyMessage.edit({ components: [] }).catch(() => {});
    } else {
       ctx.editReply({ components: [] }).catch(() => {});
    }
  });

  return collector;
}

/**
 * Handles generic interactive menus (e.g. Configuration panels).
 * @param ctx The command context (Message or Interaction)
 * @param initialPayload The initial payload to send
 * @param authorId The ID of the user who initiated the command
 * @param onCollect The callback to execute when a component is interacted with
 * @param timeout The inactivity timeout in milliseconds (default: 60000)
 */
export async function buildInteractiveMenu(
  ctx: any,
  initialPayload: any,
  authorId: string,
  onCollect: (btnInteraction: any, collector: any) => Promise<void>,
  timeout = 60000
) {
  if (!initialPayload.flags) initialPayload.flags = 32768; // V2 Container Requirement

  let replyMessage;
  if (ctx.author) {
    replyMessage = await ctx.reply(initialPayload);
  } else {
    if (ctx.deferred || ctx.replied) {
      replyMessage = await ctx.editReply(initialPayload);
    } else {
      const res = await ctx.reply(initialPayload);
      replyMessage = await ctx.fetchReply();
    }
  }

  if (!replyMessage) return;

  const collector = replyMessage.createMessageComponentCollector({
    time: timeout
  });

  collector.on("collect", async (btnInteraction: any) => {
    if (btnInteraction.user.id !== authorId) {
      return btnInteraction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `❌ | This menu is not for you.`
              }
            ]
          }
        ],
        flags: 32768 | 64
      }).catch(() => {});
    }

    try {
      await onCollect(btnInteraction, collector);
    } catch (e) {
      console.error("[ComponentHandler] Error in interactive menu callback:", e);
    }
  });

  collector.on("end", async (collected, reason) => {
    if (reason === "clicked") return; // Manually stopped, skip clearing
    if (ctx.author) {
      replyMessage.edit({ components: [] }).catch(() => {});
    } else {
      ctx.editReply({ components: [] }).catch(() => {});
    }
  });

  return collector;
}
