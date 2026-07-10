import superfetch from "node-superfetch";
import cheerio from "cheerio";

const DeezerShareLinkRegex = /^((?:https?:)\/\/)?((?:deezer)\.)?((?:page.link))\/([a-zA-Z0-9]+)/;

export async function Preprocess(url: string): Promise<string> {
    if (DeezerShareLinkRegex.test(url)) {
        const { body }: any = await superfetch.get(url);
        const $ = cheerio.load(body);
        let trackUri = $('meta[property="og:url"]').attr('content');
        return trackUri || url;
    }
    else return url;
}

