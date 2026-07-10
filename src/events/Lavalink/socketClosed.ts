import Lemonify from "../../structures/Client";
import { safeDestroy } from "../../utils/functions";

export default async (client: Lemonify, player: any, payload: any) => {
  if (player.get('moved')) return player.set('moved', false)
  if (payload.reason === 'Disconnected.' && payload.byRemote && payload.code === 4014) return await safeDestroy(client, player);
  if (!payload.byRemote) {
      setTimeout(() => {
          if (player.playing) {
              player.pause(true)
              setTimeout(() => {
                  player.pause(false)
              }, 300);
          }
      }, 2000);
  } else {
      setTimeout(() => {
          if (player.playing) {
              player.pause(true)
              setTimeout(() => {
                  player.pause(false)
              }, 200);
          }
      }, 700);
  }
};




