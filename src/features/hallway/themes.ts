export const HALLWAY_THEMES = ['workshop', 'server', 'arcade'] as const;
export type HallwayThemeId = (typeof HALLWAY_THEMES)[number];

/**
 * Every room is the same mossy cave; the theme only sets the accent colour
 * (title, screen glow, details panel). Themed props come later.
 */
export interface HallwayTheme {
  id: HallwayThemeId;
  /** Fill shown on a screen when the project has no image. */
  screenBg: number;
  /** Text colour on the screen and the room's title. */
  accent: string;
}

export const HALLWAY_THEME_DATA: Record<HallwayThemeId, HallwayTheme> = {
  workshop: { id: 'workshop', screenBg: 0x0c1a1a, accent: '#e8c060' },
  server: { id: 'server', screenBg: 0x061410, accent: '#6fe0a0' },
  arcade: { id: 'arcade', screenBg: 0x120c1c, accent: '#f0a0c8' },
};

export function getTheme(id: string | undefined): HallwayTheme {
  return HALLWAY_THEME_DATA[id as HallwayThemeId] ?? HALLWAY_THEME_DATA.workshop;
}
