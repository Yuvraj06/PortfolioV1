// Public entry for the hallway feature. Other code imports from here only.
export {
  buildHallway,
  hallwayInteractables,
  hallwayWidth,
  type Exhibit,
  type Hallway,
} from './buildHallway';
export { getTheme, HALLWAY_THEMES, type HallwayTheme, type HallwayThemeId } from '../../shared/themes';
export { imageKey as projectImageKey, openLink } from './projectScreen';
export { screenFormat, screenPicture } from '../../shared/screen';
