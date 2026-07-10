import { SpotifyID, SpotifySecret } from "../config";

/**
 * Intercepts a Lavalink track and mutates its title/author if it's from YouTube.
 * Uses iTunes public API as a highly reliable fallback to resolve real metadata.
 * @param track The Lavalink track object
 */
export async function resolveTrackMetadata(track: any): Promise<void> {
    // Disabled to guarantee 1:1 name match with YouTube title everywhere
    return;
}
