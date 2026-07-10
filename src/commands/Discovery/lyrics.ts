import lyricsfinder from "lyrics-finder";
import {  ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, ApplicationCommandOptionType } from "discord.js";
import { redis } from "../../db";
import axios from "axios";
import * as cheerio from "cheerio";

// Clean up search queries (remove noisy YouTube metadata, brackets, parentheses, and features info)
function cleanQuery(query: string): string {
  let cleaned = query;

  // 1. Remove everything after '|'
  if (cleaned.includes("|")) {
    cleaned = cleaned.split("|")[0];
  }

  // 2. Remove content inside brackets and parentheses
  cleaned = cleaned.replace(/\[.*?\]|\(.*?\)/g, "");

  // 3. Remove common YouTube/music noise keywords case-insensitively
  const noisePatterns = [
    /\bofficial\s+music\s+video\b/gi,
    /\bofficial\s+video\b/gi,
    /\bfull\s+song\s+with\s+lyrics\b/gi,
    /\blyrics\b/gi,
    /\baudio\b/gi,
    /\bvideo\b/gi,
    /\bhd\b/gi,
    /\b4k\b/gi,
    /\bt-series\b/gi
  ];

  for (const pattern of noisePatterns) {
    cleaned = cleaned.replace(pattern, "");
  }

  // 4. Remove feat./ft./featuring and all subsequent text
  cleaned = cleaned.replace(/\b(feat|ft|featuring)\b\.?.*$/gi, "");

  // 5. Normalize spacing
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  return cleaned;
}

// Normalize cache key while preserving Unicode characters
function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "") // Preserves Unicode letter/number characters and spaces
    .replace(/\s+/g, " ")
    .trim();
}

// Check if uploader/author metadata is valid or common junk channel name
function isValidAuthor(author: string): boolean {
  if (!author) return false;
  const normalized = author.trim().toLowerCase();
  const blacklist = [
    "t-series", "vevo", "unknown", "various artists", 
    "youtube", "topic", "official", "music", "channel",
    "records", "entertainment", "tseries", "t series",
    "dmc", "studio", "upload", "hgtv"
  ];
  return !blacklist.some(term => normalized.includes(term) || normalized === term);
}

// Calculate Jaccard similarity index of words
function getSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").trim();
  const s2 = str2.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").trim();

  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;

  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);

  const set1 = new Set(words1);
  const set2 = new Set(words2);
  
  const intersection = new Set([...set1].filter(w => set2.has(w)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

// 1. Fetch from LRCLIB with artist similarity matching and threshold safeguard
async function getLRCLIBLyrics(query: string, author?: string): Promise<string | null> {
  console.log("[Lyrics] Trying LRCLIB...");
  try {
    const res = await axios.get(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "LemonifyMusicBot/1.0" },
      timeout: 12000 // 12 seconds timeout for reliability
    });

    if (res.data && Array.isArray(res.data) && res.data.length > 0) {
      if (author) {
        let bestTrack = res.data[0];
        let bestScore = -1;

        for (const track of res.data) {
          const score = getSimilarity(author, track.artistName || "");
          console.log(`[Lyrics] LRCLIB: Comparing artist "${author}" against "${track.artistName}" - Score: ${score.toFixed(2)}`);
          if (score > bestScore) {
            bestScore = score;
            bestTrack = track;
          }
        }

        if (bestScore >= 0.35) {
          console.log(`[Lyrics] LRCLIB similarity score (${bestScore.toFixed(2)}) meets/exceeds threshold (0.35). Selected best track: "${bestTrack.artistName} - ${bestTrack.trackName}".`);
          const plainLyrics = bestTrack.plainLyrics || bestTrack.syncedLyrics || null;
          if (plainLyrics) return plainLyrics;
        } else {
          console.log(`[Lyrics] LRCLIB similarity score (${bestScore.toFixed(2)}) is below threshold (0.35). Falling back to first result: "${res.data[0].artistName} - ${res.data[0].trackName}".`);
          const plainLyrics = res.data[0].plainLyrics || res.data[0].syncedLyrics || null;
          if (plainLyrics) return plainLyrics;
        }
      } else {
        console.log("[Lyrics] LRCLIB: Author is undefined/invalid. Defaulting to first search result.");
        const track = res.data[0];
        const plainLyrics = track.plainLyrics || track.syncedLyrics || null;
        if (plainLyrics) {
          console.log(`[Lyrics] LRCLIB successfully resolved lyrics (first match): "${track.artistName} - ${track.trackName}".`);
          return plainLyrics;
        }
      }
    }
    console.log("[Lyrics] LRCLIB resolved with no results.");
  } catch (err: any) {
    console.error("[Lyrics] LRCLIB failed or timed out:", err.message || err);
  }
  return null;
}

// 2. Fetch from Genius API (Requires GENIUS_TOKEN) with weighted title/artist candidate scoring
async function getGeniusLyrics(query: string, author?: string, trackTitle?: string): Promise<string | null> {
  console.log("[Lyrics] Trying Genius...");
  const geniusToken = process.env.GENIUS_TOKEN;
  if (!geniusToken) {
    console.warn("[Lyrics] Genius: GENIUS_TOKEN is not defined in environment variables. Skipping Genius lookup.");
    return null;
  }

  try {
    const searchRes = await axios.get(`https://api.genius.com/search?q=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${geniusToken}` },
      timeout: 12000 // 12 seconds timeout for reliability
    });

    const hits = searchRes.data?.response?.hits;
    if (!hits || hits.length === 0) {
      console.log("[Lyrics] Genius API search resolved with no results.");
      return null;
    }

    let bestHit = hits[0];
    let bestScore = -1;

    for (const hit of hits) {
      const resTitle = hit.result?.title || "";
      const resArtist = hit.result?.primary_artist?.name || "";
      let score = 0;

      if (author && trackTitle) {
        const artistScore = getSimilarity(author, resArtist);
        const titleScore = getSimilarity(trackTitle, resTitle);
        // Weight title similarity heavily (70%) and artist similarity moderately (30%)
        score = (0.7 * titleScore) + (0.3 * artistScore);
        console.log(`[Lyrics] Genius: Comparing candidate "${resArtist} - ${resTitle}" - Score: ${score.toFixed(2)} (Title [70%]: ${titleScore.toFixed(2)}, Artist [30%]: ${artistScore.toFixed(2)})`);
      } else if (trackTitle) {
        // Rely solely on title matching if author is missing/blacklisted
        score = getSimilarity(trackTitle, resTitle);
        console.log(`[Lyrics] Genius: Comparing candidate title "${resTitle}" (Artist: "${resArtist}") - Score: ${score.toFixed(2)} (Relying solely on title matching)`);
      } else {
        const candidate = `${resArtist} ${resTitle}`;
        score = getSimilarity(query, candidate);
        console.log(`[Lyrics] Genius: Comparing candidate "${candidate}" against query "${query}" - Score: ${score.toFixed(2)}`);
      }

      if (score > bestScore) {
        bestScore = score;
        bestHit = hit;
      }
    }

    // Impose minimum confidence threshold (0.4) for Genius candidate matches
    const GENIUS_CONFIDENCE_THRESHOLD = 0.4;
    if (bestScore < GENIUS_CONFIDENCE_THRESHOLD) {
      console.log(`[Lyrics] Genius candidate rejected. Best score (${bestScore.toFixed(2)}) is below the confidence threshold (${GENIUS_CONFIDENCE_THRESHOLD}).`);
      return null;
    }

    const geniusUrl = bestHit.result?.url;
    if (!geniusUrl) {
      console.log("[Lyrics] Genius API search returned no page URL.");
      return null;
    }

    console.log(`[Lyrics] Genius: Selected best match "${bestHit.result?.primary_artist?.name} - ${bestHit.result?.title}" (Score: ${bestScore.toFixed(2)}). URL: ${geniusUrl}`);
    const pageRes = await axios.get(geniusUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36"
      },
      timeout: 12000
    });

    const $ = cheerio.load(pageRes.data);
    let lyricsText = "";

    // Modern Genius containers
    $('div[class*="Lyrics__Container"]').each((i, el) => {
      $(el).find("br").replaceWith("\n");
      lyricsText += $(el).text().trim() + "\n";
    });

    if (!lyricsText) {
      // Legacy Genius format
      $('.lyrics').each((i, el) => {
        $(el).find("br").replaceWith("\n");
        lyricsText += $(el).text().trim() + "\n";
      });
    }

    const finalLyrics = lyricsText.trim();
    if (finalLyrics) {
      console.log(`[Lyrics] Genius successfully resolved lyrics (${finalLyrics.length} chars).`);
      return finalLyrics;
    } else {
      console.log("[Lyrics] Genius successfully parsed page, but extracted empty lyrics text.");
    }
  } catch (err: any) {
    console.error("[Lyrics] Genius API failed or timed out:", err.message || err);
  }
  return null;
}

export default {
  name: "lyrics",
    cooldown: { user: 5, guild: 0 },
  aliases: ["ly"],
  category: "Discovery",
  description: "Display lyrics of the currently playing song.",
  args: false,
  usage: "",
  userPerms: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message: any, args: any[], client: any, prefix: string) => {
    try {
      const player = client.manager.get(message.guild.id);
      const rcross = client.emoji.redcross;
      const gtick = client.emoji.greentick;

    if (!player || !player.playing) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | There are no songs currently playing!`
              },
              {
                type: 14,
                divider: true
              },
              {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${message.author.username}`
              }
            ]
          }
        ],
        flags: 32768
      });
    }

    let inputQuery = args.join(" ");
    const currentTrack = player.queue.current || player.queue[0];
    let query = inputQuery;
    let trackTitle = "";
    let validatedAuthor: string | undefined = undefined;

    if (currentTrack) {
      trackTitle = currentTrack.title || "";
      if (currentTrack.author && isValidAuthor(currentTrack.author)) {
        validatedAuthor = currentTrack.author;
      } else {
        console.log(`[Lyrics] Track author "${currentTrack.author}" is invalid/blacklisted. Skipping uploader similarity matching.`);
      }
    }

    if (!query && currentTrack) {
      const author = currentTrack.author || "";
      const title = currentTrack.title || "";
      
      const cleanedTitle = cleanQuery(title);
      const cleanedAuthor = cleanQuery(author);

      if (cleanedAuthor && cleanedTitle.toLowerCase().startsWith(cleanedAuthor.toLowerCase())) {
        query = cleanedTitle;
      } else {
        query = `${author} ${title}`;
      }
    }

    if (!query) {
      return message.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Please specify a song name or play a track first!`
              },
              {
                type: 14,
                divider: true
              },
              {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${message.author.username}`
              }
            ]
          }
        ],
        flags: 32768
      });
    }

    let cleanedQuery = cleanQuery(query);
    if (!cleanedQuery) {
      cleanedQuery = query.trim();
    }
    const normalizedKey = normalizeQuery(cleanedQuery);
    const cacheKey = `lyrics:${normalizedKey}`;

    console.log(`[Lyrics] Search query: "${query}" -> Cleaned: "${cleanedQuery}"`);
    console.log(`[Lyrics] Cache key generated: "${cacheKey}"`);

    const msg = await message.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `🔍 Searching lyrics for **${cleanedQuery}**...`
            },
            {
              type: 14,
              divider: true
            },
            {
              type: 10,
              content: `-# Lemonify • Music • Requested by @${message.author.username}`
            }
          ]
        }
      ],
      flags: 32768
    });

    let lyrics: string | null = null;
    try {
      console.log("[Lyrics] Checking Redis cache...");
      lyrics = await redis.get(cacheKey);
      if (lyrics === "__NOT_FOUND__") {
        console.log(`[Lyrics] Negative cache hit! Lyrics not found (cached). Key: "${cacheKey}"`);
        return msg.edit({
          components: [
            {
              type: 17,
              components: [
                {
                  type: 10,
                  content: `${rcross} | Couldn't find any lyrics for **${cleanedQuery}**.`
                },
                {
                  type: 14,
                  divider: true
                },
                {
                  type: 10,
                  content: `-# Lemonify • Music • Requested by @${message.author.username}`
                }
              ]
            }
          ],
          flags: 32768
        });
      } else if (lyrics) {
        console.log(`[Lyrics] Cache hit! Retrieved lyrics from Redis cache.`);
        if (lyrics.length > 100000) {
          console.log(`[Lyrics] Warning: cached lyrics length (${lyrics.length}) exceeds 100,000 limit. Truncating...`);
          lyrics = lyrics.substring(0, 100000) + "\n\n...[Lyrics truncated due to length limit]...";
        }
      } else {
        console.log("[Lyrics] Cache miss.");
      }
    } catch (cacheErr) {
      console.error("[Lyrics] Failed to retrieve from Redis cache:", cacheErr);
    }

    if (!lyrics) {
      console.log(`[Lyrics] Initiating concurrent parallel lookup...`);

      const results = await Promise.allSettled([
        getLRCLIBLyrics(cleanedQuery, validatedAuthor),
        getGeniusLyrics(cleanedQuery, validatedAuthor, trackTitle)
      ]);

      const lrclibLyrics = results[0].status === "fulfilled" ? results[0].value : null;
      const geniusLyrics = results[1].status === "fulfilled" ? results[1].value : null;

      if (lrclibLyrics) {
        console.log("[Lyrics] LRCLIB lyrics selected (preferred provider).");
        lyrics = lrclibLyrics;
      } else if (geniusLyrics) {
        console.log("[Lyrics] Genius lyrics selected (LRCLIB failed or returned nothing).");
        lyrics = geniusLyrics;
      } else {
        console.log("[Lyrics] LRCLIB and Genius both failed or returned nothing.");
      }

      if (!lyrics) {
        console.log("[Lyrics] Trying lyrics-finder...");
        try {
          const artist = validatedAuthor || "";
          const title = trackTitle || cleanedQuery;
          const cleanedTitle = cleanQuery(title);
          
          if (artist && cleanedTitle) {
            console.log(`[Lyrics] Invoking lyrics-finder with title: "${cleanedTitle}", artist: "${artist}"`);
            lyrics = await lyricsfinder(cleanedTitle, artist);
          } else {
            console.log(`[Lyrics] Invoking lyrics-finder with query: "${cleanedQuery}"`);
            lyrics = await lyricsfinder(cleanedQuery, "");
          }

          if (lyrics && lyrics.trim()) {
            console.log("[Lyrics] lyrics-finder resolved successfully.");
          } else {
            console.log("[Lyrics] lyrics-finder resolved empty or failed.");
          }
        } catch (finderErr: any) {
          console.error("[Lyrics] lyrics-finder error:", finderErr.message || finderErr);
        }
      }

      if (lyrics && lyrics.trim()) {
        if (lyrics.length > 100000) {
          console.log(`[Lyrics] Warning: lyrics length (${lyrics.length}) exceeds 100,000 limit. Truncating...`);
          lyrics = lyrics.substring(0, 100000) + "\n\n...[Lyrics truncated due to length limit]...";
        }

        try {
          await redis.setex(cacheKey, 86400, lyrics);
          console.log(`[Lyrics] Successfully cached lyrics for 24 hours. Key: "${cacheKey}"`);
        } catch (cacheErr) {
          console.error("[Lyrics] Failed to save lyrics in cache:", cacheErr);
        }
      } else {
        try {
          await redis.setex(cacheKey, 3600, "__NOT_FOUND__");
          console.log(`[Lyrics] Saved negative cache entry for 1 hour. Key: "${cacheKey}"`);
        } catch (cacheErr) {
          console.error("[Lyrics] Failed to save negative cache:", cacheErr);
        }
        return msg.edit({
          components: [
            {
              type: 17,
              components: [
                {
                  type: 10,
                  content: `${rcross} | Couldn't find any lyrics for **${cleanedQuery}**.`
                },
                {
                  type: 14,
                  divider: true
                },
                {
                  type: 10,
                  content: `-# Lemonify • Music • Requested by @${message.author.username}`
                }
              ]
            }
          ],
          flags: 32768
        });
      }
    }

    const chunks: string[] = [];
    let currentChunk = "";
    const paragraphs = lyrics.split(/\n\n+/);

    for (const para of paragraphs) {
      if (para.trim().length === 0) continue;

      if (para.length > 3900) {
        const lines = para.split("\n");
        for (const line of lines) {
          if ((currentChunk + line).length > 3900) {
            chunks.push(currentChunk.trim());
            currentChunk = "";
          }
          currentChunk += line + "\n";
        }
      } else {
        const separator = currentChunk ? "\n\n" : "";
        if ((currentChunk + separator + para).length > 3900) {
          chunks.push(currentChunk.trim());
          currentChunk = para;
        } else {
          currentChunk += separator + para;
        }
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    let currentPage = 0;

    const getLyricsContainer = (pageIndex: number, disableAll = false) => {
      const comps = [
        {
          type: 10,
          content: `### 🎶 Lyrics: ${currentTrack ? currentTrack.title : cleanedQuery}\n\n${chunks[pageIndex]}`
        },
        {
          type: 14,
          divider: true
        }
      ];

      if (chunks.length > 1) {
        comps.push({
          type: 1,
          components: [
            {
              type: 2,
              customId: "lyrics_prev",
              label: "Back",
              style: 2,
              disabled: disableAll || pageIndex === 0
            },
            {
              type: 2,
              customId: "lyrics_close",
              label: "Close",
              style: 4,
              disabled: disableAll
            },
            {
              type: 2,
              customId: "lyrics_next",
              label: "Next",
              style: 2,
              disabled: disableAll || pageIndex === chunks.length - 1
            }
          ]
        } as any);
        comps.push({
          type: 14,
          divider: true
        });
      }

      comps.push({
        type: 10,
        content: `-# Lemonify • Music • Page ${pageIndex + 1}/${chunks.length} • Requested by @${message.author.username}`
      });

      return {
        type: 17,
        components: comps
      };
    };

    if (chunks.length === 1) {
      return msg.edit({
        components: [getLyricsContainer(0)],
        flags: 32768
      });
    }

    await msg.edit({
      components: [getLyricsContainer(0)],
      flags: 32768
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 300000
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({
          content: "❌ You cannot control this lyrics panel.",
          flags: 64
        });
      }

      

      if (interaction.customId === "lyrics_prev") {
        if (currentPage > 0) currentPage--;
      } else if (interaction.customId === "lyrics_next") {
        if (currentPage < chunks.length - 1) currentPage++;
      } else if (interaction.customId === "lyrics_close") {
        collector.stop("closed");
        return;
      }

      await msg.edit({
        components: [getLyricsContainer(currentPage)],
        flags: 32768
      }).catch(() => {});
    });

    collector.on("end", (collected, reason) => {
      if (reason === "closed") {
        msg.delete().catch(() => {});
      } else {
        msg.edit({
          components: [getLyricsContainer(currentPage, true)],
          flags: 32768
        }).catch(() => {});
      }
    });
    } catch (error) {
      console.error("[Lyrics Command Error]:", error);
      return message.reply({
        components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross || "❌"} | An unexpected error occurred while fetching lyrics.` }] }],
        flags: 32768
      }).catch(() => {});
    }
  },
  options: [
    {
      name: "query",
      description: "Search for specific song lyrics.",
      required: false,
      type: ApplicationCommandOptionType.String
    }
  ],

  run: async (client: any, interaction: any) => {
    try {
      const player = client.manager.get(interaction.guildId);
      const rcross = client.emoji.redcross;
      const gtick = client.emoji.greentick;

    if (!player || !player.playing) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | There are no songs currently playing!`
              },
              {
                type: 14,
                divider: true
              },
              {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
              }
            ]
          }
        ],
        flags: 32768
      });
    }

    let inputQuery = interaction.options.getString("query");
    const currentTrack = player.queue.current || player.queue[0];
    let query = inputQuery;
    let trackTitle = "";
    let validatedAuthor: string | undefined = undefined;

    if (currentTrack) {
      trackTitle = currentTrack.title || "";
      if (currentTrack.author && isValidAuthor(currentTrack.author)) {
        validatedAuthor = currentTrack.author;
      }
    }

    if (!query && currentTrack) {
      const author = currentTrack.author || "";
      const title = currentTrack.title || "";
      const cleanedTitle = cleanQuery(title);
      const cleanedAuthor = cleanQuery(author);

      if (cleanedAuthor && cleanedTitle.toLowerCase().startsWith(cleanedAuthor.toLowerCase())) {
        query = cleanedTitle;
      } else {
        query = `${author} ${title}`;
      }
    }

    if (!query) {
      return interaction.reply({
        components: [
          {
            type: 17,
            components: [
              {
                type: 10,
                content: `${rcross} | Please specify a song name or play a track first!`
              },
              {
                type: 14,
                divider: true
              },
              {
                type: 10,
                content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
              }
            ]
          }
        ],
        flags: 32768
      });
    }

    let cleanedQuery = cleanQuery(query);
    if (!cleanedQuery) {
      cleanedQuery = query.trim();
    }
    const normalizedKey = normalizeQuery(cleanedQuery);
    const cacheKey = `lyrics:${normalizedKey}`;

    const msg = await interaction.reply({
      components: [
        {
          type: 17,
          components: [
            {
              type: 10,
              content: `🔍 Searching lyrics for **${cleanedQuery}**...`
            },
            {
              type: 14,
              divider: true
            },
            {
              type: 10,
              content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
            }
          ]
        }
      ],
      flags: 32768,
      withResponse: true
    });

    let lyrics: string | null = null;
    try {
      lyrics = await redis.get(cacheKey);
      if (lyrics === "__NOT_FOUND__") {
        return interaction.editReply({
          components: [
            {
              type: 17,
              components: [
                {
                  type: 10,
                  content: `${rcross} | Couldn't find any lyrics for **${cleanedQuery}**.`
                },
                {
                  type: 14,
                  divider: true
                },
                {
                  type: 10,
                  content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
                }
              ]
            }
          ],
          flags: 32768
        });
      } else if (lyrics) {
        if (lyrics.length > 100000) {
          lyrics = lyrics.substring(0, 100000) + "\n\n...[Lyrics truncated due to length limit]...";
        }
      }
    } catch (cacheErr) {
      console.error("[Lyrics] Cache read error:", cacheErr);
    }

    if (!lyrics) {
      const results = await Promise.allSettled([
        getLRCLIBLyrics(cleanedQuery, validatedAuthor),
        getGeniusLyrics(cleanedQuery, validatedAuthor, trackTitle)
      ]);

      const lrclibLyrics = results[0].status === "fulfilled" ? results[0].value : null;
      const geniusLyrics = results[1].status === "fulfilled" ? results[1].value : null;

      if (lrclibLyrics) {
        lyrics = lrclibLyrics;
      } else if (geniusLyrics) {
        lyrics = geniusLyrics;
      }

      if (!lyrics) {
        try {
          const artist = validatedAuthor || "";
          const title = trackTitle || cleanedQuery;
          const cleanedTitle = cleanQuery(title);
          if (artist && cleanedTitle) {
            lyrics = await lyricsfinder(cleanedTitle, artist);
          } else {
            lyrics = await lyricsfinder(cleanedQuery, "");
          }
        } catch (finderErr: any) {
          console.error("[Lyrics] lyrics-finder error:", finderErr);
        }
      }

      if (lyrics && lyrics.trim()) {
        if (lyrics.length > 100000) {
          lyrics = lyrics.substring(0, 100000) + "\n\n...[Lyrics truncated due to length limit]...";
        }
        try {
          await redis.setex(cacheKey, 86400, lyrics);
        } catch (cacheErr) {
          console.error("[Lyrics] Cache write error:", cacheErr);
        }
      } else {
        try {
          await redis.setex(cacheKey, 3600, "__NOT_FOUND__");
        } catch (cacheErr) {
          console.error("[Lyrics] Cache write error:", cacheErr);
        }
        return interaction.editReply({
          components: [
            {
              type: 17,
              components: [
                {
                  type: 10,
                  content: `${rcross} | Couldn't find any lyrics for **${cleanedQuery}**.`
                },
                {
                  type: 14,
                  divider: true
                },
                {
                  type: 10,
                  content: `-# Lemonify • Music • Requested by @${interaction.user.username}`
                }
              ]
            }
          ],
          flags: 32768
        });
      }
    }

    const chunks: string[] = [];
    let currentChunk = "";
    const paragraphs = lyrics.split(/\n\n+/);

    for (const para of paragraphs) {
      if (para.trim().length === 0) continue;
      if (para.length > 3900) {
        const lines = para.split("\n");
        for (const line of lines) {
          if ((currentChunk + line).length > 3900) {
            chunks.push(currentChunk.trim());
            currentChunk = "";
          }
          currentChunk += line + "\n";
        }
      } else {
        const separator = currentChunk ? "\n\n" : "";
        if ((currentChunk + separator + para).length > 3900) {
          chunks.push(currentChunk.trim());
          currentChunk = para;
        } else {
          currentChunk += separator + para;
        }
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    let currentPage = 0;

    const getLyricsContainer = (pageIndex: number, disableAll = false) => {
      const comps = [
        {
          type: 10,
          content: `### 🎶 Lyrics: ${currentTrack ? currentTrack.title : cleanedQuery}\n\n${chunks[pageIndex]}`
        },
        {
          type: 14,
          divider: true
        }
      ];

      if (chunks.length > 1) {
        comps.push({
          type: 1,
          components: [
            {
              type: 2,
              customId: "lyrics_prev",
              label: "Back",
              style: 2,
              disabled: disableAll || pageIndex === 0
            },
            {
              type: 2,
              customId: "lyrics_close",
              label: "Close",
              style: 4,
              disabled: disableAll
            },
            {
              type: 2,
              customId: "lyrics_next",
              label: "Next",
              style: 2,
              disabled: disableAll || pageIndex === chunks.length - 1
            }
          ]
        } as any);
        comps.push({
          type: 14,
          divider: true
        });
      }

      comps.push({
        type: 10,
        content: `-# Lemonify • Music • Page ${pageIndex + 1}/${chunks.length} • Requested by @${interaction.user.username}`
      });

      return {
        type: 17,
        components: comps
      };
    };

    if (chunks.length === 1) {
      return interaction.editReply({
        components: [getLyricsContainer(0)],
        flags: 32768
      });
    }

    await interaction.editReply({
      components: [getLyricsContainer(0)],
      flags: 32768
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 300000
    });

    collector.on("collect", async (i: any) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          content: "❌ You cannot control this lyrics panel.",
          flags: 64
        });
      }

      

      if (i.customId === "lyrics_prev") {
        if (currentPage > 0) currentPage--;
      } else if (i.customId === "lyrics_next") {
        if (currentPage < chunks.length - 1) currentPage++;
      } else if (i.customId === "lyrics_close") {
        collector.stop("closed");
        return;
      }

      await i.update({
        components: [getLyricsContainer(currentPage)]
      }).catch(() => {});
    });

    collector.on("end", (collected, reason) => {
      if (reason === "closed") {
        interaction.deleteReply().catch(() => {});
      } else {
        msg.edit({
          components: [getLyricsContainer(currentPage, true)]
        }).catch(() => {});
      }
    });
    } catch (error) {
      console.error("[Lyrics Slash Error]:", error);
      return interaction.reply({
        components: [{ type: 17, components: [{ type: 10, content: `${client.emoji.redcross || "❌"} | An unexpected error occurred while fetching lyrics.` }] }],
        flags: 32768
      }).catch(() => {});
    }
  }
};
