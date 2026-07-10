import * as cheerio from 'cheerio';
import { fetch } from 'undici';
import { KazagumoTrack } from 'kazagumo';
import { logError } from "../errorLogger";

export interface SpotifyTrackMeta {
    title: string;
    author: string;
}

/**
 * Scrapes a Spotify URL via its public Embed endpoint to bypass authentication.
 */
export async function scrapeSpotifyData(url: string, client: any) {
    try {
        // Convert to embed URL which requires no authentication
        let embedUrl = url;
        if (!embedUrl.includes("/embed/")) {
            embedUrl = embedUrl.replace("open.spotify.com/", "open.spotify.com/embed/");
        }
        
        const res = await fetch(embedUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            }
        });
        
        if (!res.ok) return null;
        
        const html = await res.text();
        const $ = cheerio.load(html);
        
        const nextDataText = $('#__NEXT_DATA__').text();
        if (!nextDataText) {
            console.log("[SpotifyResolver] __NEXT_DATA__ not found in HTML!");
            return null;
        }
        
        const nextData = JSON.parse(nextDataText);
        const entity = nextData?.props?.pageProps?.state?.data?.entity;
        
        if (!entity) {
            console.log("[SpotifyResolver] entity not found in __NEXT_DATA__!");
            return null;
        }
        
        console.log(`[SpotifyResolver] Parsed Entity Type: ${entity.type}`);
        
        if (entity.type === 'track') {
            return {
                type: 'track',
                name: entity.title || entity.name,
                tracks: [{
                    title: entity.title || entity.name,
                    author: entity.artists?.[0]?.name || "Unknown Artist"
                }]
            };
        } else if (entity.type === 'playlist' || entity.type === 'album') {
            const trackList = entity.trackList || [];
            console.log(`[SpotifyResolver] Found ${trackList.length} tracks in playlist!`);
            if (trackList.length === 0) return null;
            
            return {
                type: entity.type,
                name: entity.name || `Spotify ${entity.type}`,
                tracks: trackList.map((t: any) => ({
                    title: t.title,
                    author: t.subtitle || "Unknown Artist"
                }))
            };
        }
        
        console.log("[SpotifyResolver] Unknown entity type:", entity.type);
        return null;
    } catch (e) {
        await logError(client, e, "Spotify Scrape Error", "API Error");
        return null;
    }
}

export async function resolveSpotify(query: string, kazagumo: any, requester: any, client: any) {
    const scraped = await scrapeSpotifyData(query, client);
    if (!scraped || !scraped.tracks || scraped.tracks.length === 0) return null;
    
    // Convert to unresolved Kazagumo tracks to prevent YouTube rate-limiting
    // and load massive playlists instantly.
    const resolvedTracks = scraped.tracks.map((meta: SpotifyTrackMeta, index: number) => {
        const rawTrack = {
            track: '',
            info: {
                title: meta.title,
                author: meta.author,
                uri: query,
                identifier: `spotify:track:${index}`,
                isSeekable: true,
                isStream: false,
                length: 200000,
                position: 0,
                sourceName: 'spotify'
            }
        };
        
        const track = new KazagumoTrack(rawTrack as any, requester);
        track.setKazagumo(kazagumo);
        return track;
    });
    
    if (resolvedTracks.length === 0) {
        return {
            type: "SEARCH",
            loadType: "NO_MATCHES",
            tracks: [],
            exception: null
        };
    }
    
    if (scraped.type === 'track' || resolvedTracks.length === 1) {
        return {
            type: "TRACK",
            loadType: "TRACK_LOADED",
            tracks: resolvedTracks,
            playlistInfo: { name: "", selectedTrack: 0 },
            exception: null
        };
    }
    
    return {
        type: "PLAYLIST",
        loadType: "PLAYLIST_LOADED",
        tracks: resolvedTracks,
        playlistName: scraped.name,
        playlistInfo: {
            name: scraped.name,
            selectedTrack: 0
        },
        exception: null
    };
}
