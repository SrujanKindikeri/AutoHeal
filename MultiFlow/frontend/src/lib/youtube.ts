import { API_BASE_URL } from "./api";

export interface YouTubeMetadata {
  video_id: string;
  title: string;
  author_name?: string;
  thumbnail_url: string;
  hq_thumbnail_url?: string;
  watch_url: string;
  embed_url: string;
  valid: boolean;
  is_embeddable?: boolean;
  error?: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const YOUTUBE_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^&\s]*&)*v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[^\s]*)?/gi;

/**
 * Safely extracts an 11-character YouTube video ID from a raw URL or string.
 * Strictly verifies against allowed YouTube domains to prevent URL spoofing.
 */
export function extractYouTubeId(rawStr: string): string | null {
  if (!rawStr) return null;
  const trimmed = rawStr.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  // Check matching URL patterns
  const match = YOUTUBE_URL_REGEX.exec(trimmed);
  // Reset regex state since it's global
  YOUTUBE_URL_REGEX.lastIndex = 0;

  if (match && match[1] && YOUTUBE_ID_REGEX.test(match[1])) {
    return match[1];
  }

  try {
    let urlToParse = trimmed;
    if (!urlToParse.startsWith("http://") && !urlToParse.startsWith("https://")) {
      urlToParse = `https://${urlToParse}`;
    }
    const parsed = new URL(urlToParse);
    let hostname = parsed.hostname.toLowerCase();
    if (hostname.startsWith("www.")) hostname = hostname.substring(4);

    if (hostname === "youtu.be") {
      const vid = parsed.pathname.slice(1).split("/")[0].split("?")[0];
      return YOUTUBE_ID_REGEX.test(vid) ? vid : null;
    }

    if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "music.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (parsed.pathname.startsWith("/shorts/")) {
        const vid = parsed.pathname.replace("/shorts/", "").split("/")[0].split("?")[0];
        return YOUTUBE_ID_REGEX.test(vid) ? vid : null;
      }
      if (parsed.pathname.startsWith("/embed/")) {
        const vid = parsed.pathname.replace("/embed/", "").split("/")[0].split("?")[0];
        return YOUTUBE_ID_REGEX.test(vid) ? vid : null;
      }
      const vParam = parsed.searchParams.get("v");
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }
    }
  } catch {
    // Ignore URL parse failure
  }

  return null;
}

/**
 * Finds all valid, unique YouTube links and video IDs in a message text.
 */
export function findYouTubeUrls(text: string): { url: string; videoId: string }[] {
  if (!text) return [];
  const results: { url: string; videoId: string }[] = [];
  const seenIds = new Set<string>();

  // Tokenize or scan words that resemble URLs
  const tokens = text.split(/\s+/);
  for (const token of tokens) {
    const id = extractYouTubeId(token);
    if (id && !seenIds.has(id)) {
      seenIds.add(id);
      results.push({
        url: token.startsWith("http") ? token : `https://${token}`,
        videoId: id,
      });
    }
  }

  return results;
}

// In-memory cache for fast message re-renders
const metadataCache = new Map<string, YouTubeMetadata>();

/**
 * Fetches YouTube video metadata via backend proxy or fallback oEmbed API.
 */
export async function fetchYouTubeMetadata(videoId: string): Promise<YouTubeMetadata> {
  if (!YOUTUBE_ID_REGEX.test(videoId)) {
    throw new Error("Invalid YouTube video ID format.");
  }

  if (metadataCache.has(videoId)) {
    return metadataCache.get(videoId)!;
  }

  const fallbackData: YouTubeMetadata = {
    video_id: videoId,
    title: "YouTube Video",
    author_name: "YouTube",
    thumbnail_url: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
    hq_thumbnail_url: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    watch_url: `https://www.youtube.com/watch?v=${videoId}`,
    embed_url: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&modestbranding=1&rel=0`,
    valid: true,
    is_embeddable: true,
  };

  // Try backend proxy first with auth token
  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE_URL}/api/v1/rooms/youtube-metadata/?v=${encodeURIComponent(videoId)}`, {
      headers,
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.video_id) {
        metadataCache.set(videoId, data);
        return data;
      }
    }
  } catch {
    // Continue to fallback
  }

  // Fallback to direct YouTube oEmbed API
  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`
    );
    if (oembedRes.ok) {
      const oembedData = await oembedRes.json();
      const enriched: YouTubeMetadata = {
        ...fallbackData,
        title: oembedData.title || fallbackData.title,
        author_name: oembedData.author_name || fallbackData.author_name,
        thumbnail_url: oembedData.thumbnail_url || fallbackData.thumbnail_url,
      };
      metadataCache.set(videoId, enriched);
      return enriched;
    } else if (oembedRes.status === 401 || oembedRes.status === 403) {
      fallbackData.is_embeddable = false;
      fallbackData.error = "This video is restricted or embedding has been disabled by the creator.";
    } else if (oembedRes.status === 404) {
      fallbackData.valid = false;
      fallbackData.error = "This video does not exist or has been removed.";
    }
  } catch {
    // Keep fallback
  }

  metadataCache.set(videoId, fallbackData);
  return fallbackData;
}
