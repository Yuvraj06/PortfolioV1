import { useState } from 'react';
import type { AboutContent, Category, LiveProject, Project } from '../../content/types';
import { screenFormat, screenPicture } from '../../shared/screen';
import { getTheme } from '../../shared/themes';
import { LiveCard } from '../live';
import { ProjectEntry } from '../mobile';
import { imageOrArt } from '../../shared/art';
import { SURFACE_ART } from '../../shared/mossyArt';

type Tab = 'game' | 'mobile' | 'live';

/**
 * How the selected thing looks to visitors, updating as you type. Uses the
 * real /mobile row and /live card components, so it can't drift from the site.
 */
export function Preview(props: { kind: 'project'; project: Project; room: Category; index: number } | { kind: 'live'; project: LiveProject } | { kind: 'profile'; about: AboutContent }) {
  const tabs: { id: Tab; label: string }[] =
    props.kind === 'project'
      ? [
          { id: 'game', label: 'In the game' },
          { id: 'mobile', label: '/mobile' },
        ]
      : props.kind === 'live'
        ? [{ id: 'live', label: '/live' }]
        : [{ id: 'mobile', label: '/mobile' }];
  const [chosen, setTab] = useState<Tab>(tabs[0].id);
  const tab = tabs.some((t) => t.id === chosen) ? chosen : tabs[0].id;

  return (
    <aside className="ad-preview" aria-label="Preview">
      <div className="ad-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
        <span className="ad-tabs-note">Preview</span>
      </div>

      {props.kind === 'project' && tab === 'game' && <GameSign project={props.project} accentTheme={props.room.theme} />}
      {props.kind === 'project' && tab === 'mobile' && (
        <div className="m3-page is-embed ad-mobile">
          <ul className="m3" style={{ padding: 0, listStyle: 'none' }}>
            <li>
              <ProjectEntry id="preview" project={props.project} picture={imageOrArt(props.project.image, props.room.theme, props.index)} open onToggle={() => undefined} />
            </li>
          </ul>
        </div>
      )}
      {props.kind === 'live' && (
        <div className="l2-page is-embed ad-live">
          <LiveCard project={props.project} />
        </div>
      )}
      {props.kind === 'profile' && (
        <div className="m3-page is-embed ad-mobile">
          <div className="m3 m3-head" style={{ padding: 0 }}>
            <h1>{props.about.name}</h1>
            <p>{props.about.bio}</p>
          </div>
        </div>
      )}
    </aside>
  );
}

/** The hanging rune sign as it appears in the room, with what its screen shows. */
function GameSign({ project, accentTheme }: { project: Project; accentTheme?: string }) {
  const [x0, y0, x1, y1] = SURFACE_ART.frame.window;
  const picture = screenPicture(project);
  const accent = getTheme(accentTheme).accent;
  return (
    <div className="ad-sign-wrap">
      <p className="ad-sign-title">{project.title}</p>
      <div className="ad-sign">
        <div className="ad-sign-win" style={{ left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` }}>
          {picture ? (
            <>
              <img src={picture} alt="" />
              {screenFormat(project) === 'video' && <span className="ad-play">▶</span>}
            </>
          ) : (
            <span className="ad-card-title" style={{ color: accent }}>
              {project.title}
            </span>
          )}
        </div>
      </div>
      <p className="ad-hint">Zoomed in, the screen shows {screenFormat(project) === 'video' ? 'the video, with the title and links along the bottom' : 'the description, tech and links'}.</p>
    </div>
  );
}
