/** The video id from any common YouTube link (watch, youtu.be, shorts, embed), or null. */
export function youtubeId(url: string | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/** Embed URL that plays muted, on a loop, without controls (privacy-enhanced domain). */
export function youtubeEmbedUrl(id: string) {
  const p = new URLSearchParams({ autoplay: '1', mute: '1', loop: '1', playlist: id, controls: '0', playsinline: '1', rel: '0' });
  return `https://www.youtube-nocookie.com/embed/${id}?${p}`;
}
