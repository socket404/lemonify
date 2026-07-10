import { AttachmentBuilder } from "discord.js";
import { GlobalFonts, createCanvas, Canvas, Image, SKRSContext2D, loadImage } from "@napi-rs/canvas";
import { logError } from "./errorLogger";
import path from "path";

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  try {
    const fontsPath = path.join(process.cwd(), "src", "assets", "fonts");
    GlobalFonts.registerFromPath(path.join(fontsPath, "Poppins-Regular.ttf"), "Poppins");
    GlobalFonts.registerFromPath(path.join(fontsPath, "Poppins-Medium.ttf"), "Poppins-Medium");
    GlobalFonts.registerFromPath(path.join(fontsPath, "Poppins-SemiBold.ttf"), "Poppins-SemiBold");
    GlobalFonts.registerFromPath(path.join(fontsPath, "Poppins-Bold.ttf"), "Poppins-Bold");
    fontsRegistered = true;
  } catch (e) {
    console.error("Failed to register custom Poppins fonts:", e);
  }
}

function truncate(ctx: any, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (
    ctx.measureText(text + "...").width > maxWidth &&
    text.length > 0
  ) {
    text = text.slice(0, -1);
  }
  return text + "...";
}

function formatDuration(ms: number) {
  const totalSecs = Math.floor(ms / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;
  
  const secondsStr = seconds.toString().padStart(2, '0');
  if (hours > 0) {
    const minutesStr = minutes.toString().padStart(2, '0');
    return `${hours}:${minutesStr}:${secondsStr}`;
  } else {
    return `${minutes}:${secondsStr}`;
  }
}

export async function generatePlayerCard(client: any, player: any, overrideTrack?: any): Promise<AttachmentBuilder> {
  registerFonts();

  const currentTrack = overrideTrack || player.queue.current;
  if (!currentTrack) {
    throw new Error("No track is currently playing.");
  }

  // Get metadata properties
  const title = currentTrack.title || "Unknown Title";
  const author = currentTrack.author || "Unknown Artist";
  const duration = currentTrack.length || currentTrack.duration || 0;
  const { getDynamicPosition } = require("./playerUpdateManager");
  const position = getDynamicPosition(player);
  const thumbnail = currentTrack.thumbnail || client.user.displayAvatarURL({ extension: "png", size: 512 });

  // 3x Scaling for 4K crispness!
  const scaleM = 3;
  const logicalWidth = 600;
  const logicalHeight = 200;
  
  const width = logicalWidth * scaleM; // 1800
  const height = logicalHeight * scaleM; // 600

  const canvas = createCanvas(width, height); 
  const ctx = canvas.getContext("2d");
  
  function drawRoundedRect(c: any, x: number, y: number, w: number, h: number, r: number) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // Clip rounded corners for the entire card
  ctx.save();
  drawRoundedRect(ctx, 0, 0, width, height, 16 * scaleM);
  ctx.clip();

  // Static Aesthetic Colors (Matching Canvas 6)
  const accentColor = "#F5D13B"; 
  const glowColor = "rgba(245, 209, 59, 0.5)";

  // 1. Draw Aesthetic Background
  let bgImage;
  try {
    bgImage = await loadImage(path.join(process.cwd(), "src", "assets", "images", "player_bg.webp"));
  } catch(e) {}

  if (bgImage) {
    const imgScale = Math.max(width / bgImage.width, height / bgImage.height);
    const x = (width / 2) - (bgImage.width / 2) * imgScale;
    const y = (height / 2) - (bgImage.height / 2) * imgScale;
    ctx.drawImage(bgImage, x, y, bgImage.width * imgScale, bgImage.height * imgScale);
  } else {
    ctx.fillStyle = "#1E1E22";
    ctx.fillRect(0, 0, width, height);
  }

  // Dark gradient overlay from bottom up to make text pop
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.2)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.8)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const centerX = width / 2;

  // Header
  ctx.textAlign = "center";
  ctx.fillStyle = accentColor;
  ctx.font = `${12 * scaleM}px Poppins-Bold`;
  ctx.fillText("NOW PLAYING", centerX, 45 * scaleM);

  // Title
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `${28 * scaleM}px Poppins-Bold`;
  
  // Truncate title if too long
  let displayTitle = title;
  if (ctx.measureText(displayTitle).width > width - (40 * scaleM)) {
      while (ctx.measureText(displayTitle + "...").width > width - (40 * scaleM)) {
          displayTitle = displayTitle.slice(0, -1);
      }
      displayTitle += "...";
  }
  ctx.fillText(displayTitle, centerX, 85 * scaleM);

  // Artist
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.font = `${16 * scaleM}px Poppins-Medium`;
  ctx.fillText(author, centerX, 115 * scaleM);

  // Progress Bar
  const progressX = 40 * scaleM;
  const progressY = 155 * scaleM;
  const progressW = 520 * scaleM;
  const progressH = 5 * scaleM;
  const percent = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;

  // Background track line
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  drawRoundedRect(ctx, progressX, progressY, progressW, progressH, 2.5 * scaleM);
  ctx.fill();

  // Active Progress with Glow
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12 * scaleM;
  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, progressX, progressY, Math.max(0.1, progressW * percent), progressH, 2.5 * scaleM);
  ctx.fill();
  ctx.restore();
  
  // Slider knob/circle
  const knobRadius = 7 * scaleM;
  const knobX = Math.max(progressX + knobRadius, Math.min(progressX + progressW - knobRadius, progressX + progressW * percent));
  
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
  ctx.shadowBlur = 6 * scaleM;
  ctx.beginPath();
  ctx.arc(knobX, progressY + (2.5 * scaleM), knobRadius, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.closePath();
  ctx.restore();

  // Timestamps


  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.font = `${12 * scaleM}px Poppins-Medium`;
  ctx.textAlign = "left";
  ctx.fillText(formatDuration(position), progressX, 182 * scaleM);
  ctx.textAlign = "right";
  ctx.fillText(formatDuration(duration), progressX + progressW, 182 * scaleM);

  ctx.restore(); // end global clip

  const buffer = canvas.toBuffer("image/png");
  
  // Cache the generated buffer in RAM for instant, zero-latency retrieval by /nowplaying
  if (player) {
    player.currentCardBuffer = buffer;
  }
  
  return new AttachmentBuilder(buffer, { name: "nowplaying.png" });
}

export async function updatePlayerCard(client: any, player: any): Promise<void> {
  try {
    if (!player || !player.nowPlayingMessage) return;
    


    const attachment = await generatePlayerCard(client, player);
    await player.nowPlayingMessage.edit({
      files: [attachment]
    }).catch(() => {});
  } catch (err: any) {
    await logError(client, err, "Failed to update player card", "Canvas Error");
  }
}
