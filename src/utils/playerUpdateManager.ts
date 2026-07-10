export function getDynamicPosition(player: any): number {
  if (!player.queue.current) return 0;
  if (player.paused) return player.position || 0;
  
  const elapsed = Date.now() - (player.lastPositionUpdate || Date.now());
  const calculated = (player.position || 0) + elapsed;
  const duration = player.queue.current.length || player.queue.current.duration || 0;
  
  return Math.min(duration, calculated);
}

export async function queueUpdate(client: any, player: any): Promise<void> {
  // 1. Check if player has a now playing message at all
  if (!player.nowPlayingMessage) return;

  // 2. Throttle check: If within 1s cooldown window, flag for pending update and exit
  if (player.nextAllowedUpdateAt && Date.now() < player.nextAllowedUpdateAt) {
    player.pendingUpdate = true;
    return;
  }

  // 3. Concurrency check: If already updating, flag for pending update and exit
  if (player.isUpdating) {
    player.pendingUpdate = true;
    return;
  }

  // 4. Ensure there is actually a track playing before attempting to draw a card
  if (!player.queue.current) return;



  player.isUpdating = true;
  
  // Set next allowed update to 1 second from now
  player.nextAllowedUpdateAt = Date.now() + 1000;

  try {
    const { generatePlayerCard } = require("./playerCard");
    const attachment = await generatePlayerCard(client, player);
    
    if (!player.nowPlayingMessage) return;

    await player.nowPlayingMessage.edit({
      files: [attachment]
    });
    player.lastCardUpdate = Date.now();
  } catch (error: any) {
    // Handle deleted messages or missing permissions gracefully
    if (error.code === 10008 || error.code === 50013 || error.code === 50001) {
      player.nowPlayingMessage = null;
    } else {
      console.error("[Player Message Manager Error]", error);
    }
  } finally {
    player.isUpdating = false;
    
    // 4. Post-execution trigger: Schedule execution exactly when the cooldown window expires
    if (player.pendingUpdate) {
      player.pendingUpdate = false;
      const delay = Math.max(0, player.nextAllowedUpdateAt - Date.now());
      setTimeout(() => {
        queueUpdate(client, player).catch(() => {});
      }, delay);
    }
  }
}
