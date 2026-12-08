/**
 * Built-in pictures for projects without a screenshot: each room's props in a
 * soft teal glow (public/sprites/mossy/art/, made by tools/build_mossy.py).
 * A project can pick one as `image: 'art:<key>'`; on /mobile, projects with
 * no image at all get one from their room automatically.
 */
export const ART_BY_THEME: Record<string, string[]> = {
  workshop: ['bot', 'workbench', 'gears'],
  server: ['monolith', 'tablet', 'cables'],
  arcade: ['cabinet', 'controller', 'cartridges'],
};

export const ART_KEYS = Object.values(ART_BY_THEME).flat();

const ART_BASE = `${import.meta.env.BASE_URL}sprites/mossy/art/`;

export function artUrl(key: string) {
  return `${ART_BASE}${key}.jpg`;
}

/** Turns an `image` value (URL or 'art:<key>') into a URL, or null if there's nothing usable. */
export function resolveImage(image: string | undefined): string | null {
  if (!image) return null;
  if (image.startsWith('art:')) {
    const key = image.slice(4);
    return ART_KEYS.includes(key) ? artUrl(key) : null;
  }
  return image;
}

/** A project's picture, falling back to its room's art (cycled by position). */
export function imageOrArt(image: string | undefined, theme: string | undefined, index: number): string {
  const own = resolveImage(image);
  if (own) return own;
  const set = ART_BY_THEME[theme ?? ''] ?? ART_KEYS;
  return artUrl(set[index % set.length]);
}
