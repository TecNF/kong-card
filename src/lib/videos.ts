// Most-viewed videos per channel, split over 64 small files so that opening a
// card downloads only a few KB. Written by research/v2/videos_out.py.

export interface TopVideo {
  id: string;
  title: string;
  views: number;
  short: boolean;
}

type Row = [string, string, number, 0 | 1];

const SHARDS = 64;
const cache = new Map<number, Promise<Record<string, Row[]>>>();

function shardOf(channelId: string): number {
  let n = 0;
  for (const c of channelId) n += c.charCodeAt(0);
  return n % SHARDS;
}

export async function loadTopVideos(channelId: string): Promise<TopVideo[]> {
  const n = shardOf(channelId);
  let file = cache.get(n);
  if (!file) {
    file = fetch(`videos/${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`videos/${n}.json: ${r.status}`);
      return r.json();
    });
    file.catch(() => cache.delete(n));
    cache.set(n, file);
  }
  return ((await file)[channelId] ?? []).map(([id, title, views, short]) => ({ id, title, views, short: short === 1 }));
}

export const videoUrl = (v: TopVideo) => (v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);
export const thumbUrl = (v: TopVideo) => `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
