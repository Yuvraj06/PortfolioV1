import Phaser from 'phaser';
import { loadAllSprites } from '../../shared/sprites';
import { generatePlaceholderTextures } from '../placeholderTextures';
import { content } from '../../content/loadContent';
import { projectImageKey, screenPicture } from '../../features/hallway';
import { loadFonts } from '../../shared/fonts';

/** Loads every asset once, then hands off to the world. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    generatePlaceholderTextures(this);
    loadAllSprites(this);
    // Screen pictures: uploads, built-in art, or YouTube thumbnails. Loaded with
    // CORS so other-site images can go on the GPU; one that fails just leaves
    // that screen showing its title card.
    this.load.setCORS('anonymous');
    const pictures = new Set(content.categories.flatMap((c) => c.projects.map(screenPicture)).filter((p) => p !== null));
    pictures.forEach((url) => this.load.image(projectImageKey(url), url));
  }

  create() {
    // Text is drawn once into textures, so the fonts must be ready first.
    loadFonts().then(() => this.scene.start('World'));
  }
}
