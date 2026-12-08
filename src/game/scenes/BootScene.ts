import Phaser from 'phaser';
import { loadAllSprites, applyPixelFilter } from '../../shared/sprites';
import { generatePlaceholderTextures } from '../placeholderTextures';
import { content } from '../../content/loadContent';
import { projectImageKey } from '../../features/hallway';

/** Loads every asset once, then hands off to the world. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    generatePlaceholderTextures(this);
    loadAllSprites(this);
    content.categories.forEach((category) =>
      category.projects.forEach((project) => {
        if (project.image) this.load.image(projectImageKey(project), project.image);
      }),
    );
  }

  create() {
    applyPixelFilter(this);
    this.scene.start('World');
  }
}
