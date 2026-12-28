// frontend/src/utils/youtube.ts
import { isValidYouTubeVideoId, sanitizeText } from './security';

export interface YouTubeVideo {
  videoId: string;
  title: string;
  artist?: string;
}

const MAX_PLAYLIST_PAGES = 10;
const FETCH_TIMEOUT_MS = 10000;

export const fetchPlaylistVideos = async (playlistId: string): Promise<YouTubeVideo[]> => {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (!apiKey || !playlistId) {
    return [];
  }

  const allVideos: YouTubeVideo[] = [];
  let nextPageToken = '';
  let pageCount = 0;

  try {
    do {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      try {
        const params = new URLSearchParams({
          part: 'snippet',
          playlistId,
          key: apiKey,
          maxResults: '50',
        });
        if (nextPageToken) {
          params.set('pageToken', nextPageToken);
        }

        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        const items = Array.isArray(data?.items) ? data.items : [];

        for (const item of items) {
          const videoId = item?.snippet?.resourceId?.videoId;
          const rawTitle = item?.snippet?.title;
          if (
            !isValidYouTubeVideoId(videoId) ||
            rawTitle === 'Private video' ||
            rawTitle === 'Deleted video'
          ) {
            continue;
          }
          allVideos.push({
            videoId,
            title: sanitizeText(rawTitle, 120, 'Untitled'),
          });
        }

        nextPageToken = typeof data?.nextPageToken === 'string' ? data.nextPageToken : '';
        pageCount += 1;
      } finally {
        clearTimeout(timeoutId);
      }
    } while (nextPageToken && pageCount < MAX_PLAYLIST_PAGES);

    return allVideos;
  } catch (error) {
    console.error('YouTube API Error:', error);
    return [];
  }
};