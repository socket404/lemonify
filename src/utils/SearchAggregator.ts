import multisort from "multisort";

const validPlatforms = ["youtube music", "youtube", "soundcloud", "spotify"];

class SearchQuery {
    public source: string;
    public query: string;

    constructor(platform: string, query: string) {
        this.source = platform;
        this.query = query;
    }
}

function isUrl(string: string): boolean {
    let url: URL;
    try {
      url = new URL(string);
    } catch (_) {
      return false;
    }
    return url.protocol === "http:" || url.protocol === "https:";
}

function loadPlatforms(client: any): string[] {
    const { SearchPlatform, AggregatedSearchOrder } = client.config;
    const searchPlatforms: string[] = [];

    if (AggregatedSearchOrder) {
        let platforms = AggregatedSearchOrder.split(',');
        platforms.forEach((platform: string) => {
            platform = platform.trim();
            if (validPlatforms.includes(platform) && !searchPlatforms.includes(platform)) {
                searchPlatforms.push(platform);
            }
        });            
    }
    if (searchPlatforms.length === 0) {
        searchPlatforms.push(SearchPlatform.trim());
    }

    return searchPlatforms;
}

export const AggregatedSearchSuggestions = async function(client: any, query: string, requester: any) {
        const sortCriteria = [
            "author",
            "title"
        ];

        if (isUrl(query)) {
            const result = await client.manager.search(query, { requester: requester });
            const searchSuggestions = result.tracks.slice(0, 5);
            return (result.loadType === "TRACK_LOADED" || result.loadType === "SEARCH_RESULT") ? searchSuggestions.map((track: any) => ({
                name: `${track.title} – ${track.author}`.slice(0, 100),
                value: query
            })) : false;
        }

        const searchPlatforms = loadPlatforms(client);
        const searchTasks: Promise<any>[] = [];

        searchPlatforms.forEach(platform => {
            let engine = "youtube";
            if (platform === "youtube music" || platform === "ytm") engine = "youtube_music";
            else if (platform === "soundcloud" || platform === "sc") engine = "soundcloud";
            else if (platform === "spotify" || platform === "sp") engine = "spotify";
            
            searchTasks.push(client.manager.search(query, { requester: requester, engine: engine }));
        });

        const searchResults = await Promise.all(searchTasks);
        let searchSuggestions: any[] = [];

        for (let i = 0; i < searchPlatforms.length; i++) {
            if (!(searchResults[i].loadType === "TRACK_LOADED" || searchResults[i].loadType === "SEARCH_RESULT")) continue;

            const platformBadge = client.emoji[searchPlatforms[i]] || "";
            let platformSuggestions = searchResults[i].tracks.slice(0, 4);
            platformSuggestions = multisort(platformSuggestions, sortCriteria);

            searchSuggestions = searchSuggestions.concat(
                platformSuggestions.map((track: any) => ({
                    name: `${platformBadge}${track.title} – ${track.author}`.slice(0, 100),
                    value: track.uri
                }))
            );
        }
        return searchSuggestions.length > 0 ? searchSuggestions.filter((item: any) => item.value.length < 100) : false;
    }
