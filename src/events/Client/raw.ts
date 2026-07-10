export default {
  name: "raw",
  run: async (client: any, data: any) => {
    client.manager.updateVoiceState(data);
  }
};





