import type Phaser from 'phaser';

/**
 * Two fonts, bundled with the site (@fontsource, imported in main.tsx):
 * Alegreya SC for titles, Alegreya Sans for everything else. The title
 * screen's pixel lettering is separate and unchanged.
 */
export const FONT_TITLE = '"Alegreya SC", Georgia, serif';
export const FONT_BODY = '"Alegreya Sans", system-ui, sans-serif';

/** How many texture pixels per text pixel. */
export const TEXT_RESOLUTION = 3;

/** Text colours, tinted toward the cave so words sit in the scene rather than on top of it. */
export const TextColour = {
  title: '#dcefe4',
  body: '#b9d8cb',
  onWood: '#e9f1e8',
} as const;

interface CaveTextOptions {
  title?: boolean;
  color?: string;
  bold?: boolean;
  wrap?: number;
  align?: 'left' | 'center' | 'right';
  lineSpacing?: number;
}

/**
 * Style for any in-game text. Instead of a hard black outline, a soft dark
 * teal halo (blurred shadow) keeps it readable while letting it blend into
 * the fog behind.
 */
export function caveText(size: number, o: CaveTextOptions = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: o.title ? FONT_TITLE : FONT_BODY,
    fontSize: `${size}px`,
    fontStyle: o.bold || o.title ? 'bold' : 'normal',
    color: o.color ?? (o.title ? TextColour.title : TextColour.body),
    align: o.align,
    lineSpacing: o.lineSpacing,
    wordWrap: o.wrap ? { width: o.wrap } : undefined,
    stroke: '#06201f',
    strokeThickness: 1,
    shadow: { offsetX: 0, offsetY: 1, color: '#021012', blur: 6, fill: true, stroke: true },
    // Rendered at 3x: the canvas is drawn at up to 2x and then stretched to the
    // window, so 1x text textures came out soft and jagged.
    resolution: TEXT_RESOLUTION,
  };
}

/** Waits for the bundled fonts so Phaser never draws text in a fallback font. */
export function loadFonts(): Promise<unknown> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  return Promise.all([
    document.fonts.load(`700 24px ${FONT_TITLE}`),
    document.fonts.load(`400 14px ${FONT_BODY}`),
    document.fonts.load(`700 14px ${FONT_BODY}`),
  ]).catch(() => undefined);
}
