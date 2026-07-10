import Lemonify from "../../structures/Client";

export default async (client: Lemonify, player: any, data: any) => {
  player.lastPositionUpdate = Date.now();
};
