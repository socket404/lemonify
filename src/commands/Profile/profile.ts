import {  AttachmentBuilder, ApplicationCommandOptionType } from "discord.js";
import { prisma } from "../../db";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import fs from "fs";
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

function formatPlaytime(ms: bigint | number) {
    const totalMs = Number(ms);
    const totalSeconds = Math.floor(totalMs / 1000);
    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);

    if (totalHours > 0) {
        const remainingMinutes = totalMinutes % 60;
        return `${totalHours}h ${remainingMinutes}m`;
    }
    return `${totalMinutes}m`;
}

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

async function generateProfileCanvas(user: any, dbUser: any, globalRank: number | string) {
    // 2K Canvas dimensions
    const canvas = createCanvas(2000, 1200);
    const ctx = canvas.getContext("2d");

    ctx.save();
    drawRoundedRect(ctx, 0, 0, 2000, 1200, 48);
    ctx.clip();

    // 1. Background Image
    const bgPath = path.join(process.cwd(), "src", "assets", "images", "profile_bg.png");
    let bgLoaded = false;
    try {
        if (fs.existsSync(bgPath)) {
            const bg = await loadImage(bgPath);
            ctx.drawImage(bg, 0, 0, 2000, 1200);
            bgLoaded = true;
        }
    } catch (e) {}

    if (!bgLoaded) {
        ctx.fillStyle = "#0A0A0C";
        ctx.fillRect(0, 0, 2000, 1200);
    }

    // Glowing accents
    const goldGlow1 = ctx.createRadialGradient(1800, 200, 100, 1800, 200, 1000);
    goldGlow1.addColorStop(0, "rgba(241, 196, 15, 0.12)");
    goldGlow1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = goldGlow1;
    ctx.fillRect(0, 0, 2000, 1200);

    const goldGlow2 = ctx.createRadialGradient(200, 1000, 100, 200, 1000, 1000);
    goldGlow2.addColorStop(0, "rgba(241, 196, 15, 0.1)");
    goldGlow2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = goldGlow2;
    ctx.fillRect(0, 0, 2000, 1200);

    // 2. Left Panel: User Profile Capsule
    ctx.fillStyle = "rgba(15, 15, 18, 0.85)";
    ctx.strokeStyle = "rgba(241, 196, 15, 0.2)";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 80, 80, 620, 1040, 40);
    ctx.fill();
    ctx.stroke();

    const avatarUrl = user.displayAvatarURL({ extension: "png", size: 512 });
    const avatarX = 390;
    const avatarY = 300;
    const avatarRadius = 150;

    ctx.save();
    const ringGrad = ctx.createLinearGradient(240, 150, 540, 450);
    ringGrad.addColorStop(0, "#FFE259");
    ringGrad.addColorStop(1, "#FFA751");
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 12;
    ctx.shadowColor = "rgba(241, 196, 15, 0.4)";
    ctx.shadowBlur = 36;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.closePath();
    ctx.restore();

    try {
        const avatarImg = await loadImage(avatarUrl);
        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(avatarImg, avatarX - avatarRadius, avatarY - avatarRadius, avatarRadius * 2, avatarRadius * 2);
        ctx.restore();
    } catch (avatarError) {
        ctx.beginPath();
        ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#1E1E22";
        ctx.fill();
        ctx.closePath();
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "60px Poppins-Bold";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(user.username, 390, 520);

    const tagText = user.discriminator && user.discriminator !== "0" ? `#${user.discriminator}` : "";
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.font = "32px Poppins";
    ctx.fillText(tagText || `@${user.username}`, 390, 584);

    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    drawRoundedRect(ctx, 170, 650, 440, 84, 42);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = "28px Poppins-Medium";
    ctx.fillText("MEMBER", 390, 692);
    ctx.restore();

    const joinedYear = user.createdAt.getFullYear();
    const joinedMonth = user.createdAt.toLocaleString("default", { month: "short" }).toUpperCase();
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.font = "24px Poppins-Medium";
    ctx.fillText("JOINED DISCORD", 390, 850);
    ctx.fillStyle = "#FFE259";
    ctx.font = "36px Poppins-SemiBold";
    ctx.fillText(`${joinedMonth} ${joinedYear}`, 390, 900);

    // 3. Right Panel: Stats & Achievements
    ctx.fillStyle = "rgba(15, 15, 18, 0.7)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    drawRoundedRect(ctx, 740, 80, 1180, 1040, 40);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFE259";
    ctx.font = "28px Poppins-Bold";
    ctx.textAlign = "left";
    ctx.fillText("MUSIC DASHBOARD & BADGES", 800, 150);

    const activeBadges: { name: string; color: string }[] = [];
    const badgeStyles: Record<string, { name: string; color: string }> = {
        developer: { name: "Developer", color: "#FFD700" },
        dev_queen: { name: "Dev Queen", color: "#FD79A8" },
        co_dev: { name: "Co Dev", color: "#FFEA19" },
        admin: { name: "Admin", color: "#E84393" },
        mod: { name: "Mod", color: "#2D3436" },
        helper: { name: "Helper", color: "#0984E3" },
        support_team: { name: "Support Team", color: "#74B9FF" },
        bug_hunter: { name: "Bug Hunter", color: "#2ECC71" },
        sponsor: { name: "Sponsor", color: "#FFD700" },
        vip: { name: "VIP", color: "#FFD700" },
        partner: { name: "Partner", color: "#E84393" },
        supporter: { name: "Supporter", color: "#FFD700" },
        streak_master: { name: "Streak Master", color: "#FF7675" },
        music_lover: { name: "Music Lover", color: "#00CEC9" }
    };

    const userBadges = dbUser.badges || [];
    for (const badgeKey of userBadges) {
        const style = badgeStyles[badgeKey.toLowerCase()];
        if (style) activeBadges.push(style);
    }

    let badgeX = 800;
    const badgeY = 196;
    const badgeH = 60;

    if (activeBadges.length === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        drawRoundedRect(ctx, badgeX, badgeY, 360, badgeH, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.font = "26px Poppins-Medium";
        ctx.fillText("No support badges", badgeX + 30, badgeY + 30);
    } else {
        for (const badge of activeBadges.slice(0, 5)) {
            ctx.font = "24px Poppins-Bold";
            const textWidth = ctx.measureText(badge.name.toUpperCase()).width;
            const pillW = textWidth + 64;

            ctx.fillStyle = badge.color + "1F";
            ctx.strokeStyle = badge.color + "66";
            drawRoundedRect(ctx, badgeX, badgeY, pillW, badgeH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = badge.color;
            ctx.beginPath();
            ctx.arc(badgeX + 28, badgeY + 30, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.closePath();

            ctx.fillStyle = "#FFFFFF";
            ctx.fillText(badge.name.toUpperCase(), badgeX + 50, badgeY + 30);
            badgeX += pillW + 24;
        }
    }

    const genres = ["Lo-Fi / Chill", "Pop / Synthwave", "Hip-Hop / Rap", "EDM / House", "Rock / Indie", "Acoustic / Folk", "Jazz / Blues"];
    const favGenre = genres[Number(BigInt(user.id) % 7n)];

    const stats = [
        { label: "COMMANDS USED", value: dbUser.commandsUsed.toLocaleString(), icon: "💬", color: "#FFEA19" },
        { label: "SONGS STREAMED", value: dbUser.songsPlayed.toLocaleString(), icon: "🎵", color: "#FFD700" },
        { label: "TOTAL PLAYTIME", value: formatPlaytime(dbUser.playtime), icon: "⏳", color: "#E8A90A" },
        { label: "DAILY STREAK", value: `${dbUser.listeningStreak} days`, icon: "🔥", color: "#FFA751" },
        { label: "FAVORITE GENRE", value: favGenre, icon: "🎧", color: "#FFE259" },
        { label: "GLOBAL RANK", value: typeof globalRank === "number" ? `#${globalRank}` : globalRank, icon: "🏆", color: "#FFF200" }
    ];

    let statIndex = 0;
    const colWidth = 520;
    const rowHeight = 220;
    const gapX = 40;
    const gapY = 40;

    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
            if (statIndex >= stats.length) break;
            const s = stats[statIndex];
            const boxX = 800 + col * (colWidth + gapX);
            const boxY = 300 + row * (rowHeight + gapY);

            ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
            ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
            drawRoundedRect(ctx, boxX, boxY, colWidth, rowHeight, 28);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = s.color;
            drawRoundedRect(ctx, boxX, boxY + 36, 10, rowHeight - 72, 5);
            ctx.fill();

            ctx.fillStyle = s.color + "1F";
            ctx.beginPath();
            ctx.arc(boxX + 76, boxY + 110, 48, 0, Math.PI * 2);
            ctx.fill();
            ctx.closePath();

            ctx.fillStyle = s.color;
            ctx.font = "44px Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(s.icon, boxX + 76, boxY + 110);

            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.font = "22px Poppins-Bold";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(s.label, boxX + 150, boxY + 80);

            ctx.fillStyle = "#FFFFFF";
            ctx.font = "48px Poppins-Bold";
            ctx.fillText(s.value, boxX + 150, boxY + 140);

            statIndex++;
        }
    }

    ctx.restore();
    return canvas.toBuffer("image/png");
}

export default {
    name: "profile",
    category: "Profile",
    aliases: ["pr", "userinfo"],
    description: "Generate and view your global Lemonify Music Profile.",
    args: false,
    usage: "[@user | user_id]",
    userPerms: [],
    owner: false,
    cooldown: { user: 15, guild: 5 },

    execute: async (message: any, args: any[], client: any, prefix: string) => {
        registerFonts();

        const user = message.mentions.users.first() || client.users.cache.get(args[0]) || message.author;
        if (user.bot) return message.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Bots don't have music profiles.` }] }] });

        let dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        if (!dbUser) dbUser = await prisma.user.create({ data: { id: user.id } });

        let globalRankStr: number | string = "Unranked";
        if (Number(dbUser.playtime) > 0) {
            globalRankStr = await prisma.user.count({ where: { playtime: { gt: dbUser.playtime } } }) + 1;
        }
        
        const m = await message.reply({ content: `${client.emoji.loading} | Rendering profile card for **${user.username}**...` });
        
        const buffer = await generateProfileCanvas(user, dbUser, globalRankStr);
        const attachment = new AttachmentBuilder(buffer, { name: `profile-${user.id}.png` });

        await m.edit({
            content: `### 💳 Lemonify Music Profile\nViewing global statistics and badges for **${user.username}**:`,
            files: [attachment]
        });
    },

    options: [
        {
            name: "user",
            description: "The user to view the profile for.",
            type: ApplicationCommandOptionType.User,
            required: false
        }
    ],

    run: async (client: any, interaction: any) => {
        registerFonts();
        

        const user = interaction.options.getUser("user") || interaction.user;
        if (user.bot) {
            return interaction.reply({ components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross} | Bots don't have music profiles.` }] }] , flags: 32768 | 64 });
        }

        let dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        if (!dbUser) dbUser = await prisma.user.create({ data: { id: user.id } });

        let globalRankStr: number | string = "Unranked";
        if (Number(dbUser.playtime) > 0) {
            globalRankStr = await prisma.user.count({ where: { playtime: { gt: dbUser.playtime } } }) + 1;
        }
        
        const buffer = await generateProfileCanvas(user, dbUser, globalRankStr);
        const attachment = new AttachmentBuilder(buffer, { name: `profile-${user.id}.png` });

        await interaction.reply({
            content: `### 💳 Lemonify Music Profile\nViewing global statistics and badges for **${user.username}**:`,
            files: [attachment]
        });
    }
};
