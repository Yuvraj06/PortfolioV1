import { useCallback, useEffect, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { GameEvent, gameEvents, startGame } from './game/gameEvents';
import { TitleScreen } from './features/title';
import { content } from './content/loadContent';
import type { Project } from './content/types';
import { FONT_BODY } from './shared/fonts';
import { projectLinks } from './shared/projectLinks';

interface ProjectViewPayload {
  project: Project;
  categoryTitle: string;
}

/** The game needs a keyboard and a reasonably wide screen. */
function detectDesktop() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 900;
}

function App() {
  const [canPlay] = useState(detectDesktop);
  const [playing, setPlaying] = useState(false);
  const [activeView, setActiveView] = useState<ProjectViewPayload | null>(null);

  useEffect(() => {
    const onProjectView = (payload: ProjectViewPayload | null) => setActiveView(payload);
    gameEvents.on(GameEvent.ProjectView, onProjectView);
    return () => {
      gameEvents.off(GameEvent.ProjectView, onProjectView);
    };
  }, []);

  const handlePlay = useCallback(() => setPlaying(true), []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Phones and tablets only get the title screen's links, so the game never loads there. */}
      {canPlay && <PhaserGame />}
      {!playing && <TitleScreen links={content.site} canPlay={canPlay} onZoomStart={startGame} onPlay={handlePlay} />}
      {playing && (
        <a
          href={content.site.portfolio}
          className="modal-btn"
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            padding: '8px 16px',
            background: 'rgba(0, 0, 0, 0.7)',
            color: '#fff',
            fontFamily: FONT_BODY,
            fontSize: 15,
            textDecoration: 'none',
            borderRadius: 4,
            border: '1px solid rgba(255, 255, 255, 0.3)',
          }}
        >
          Skip to full portfolio →
        </a>
      )}
      {/* The details show on the in-game screen; this mirrors them for screen readers only. */}
      <div aria-live="polite" className="sr-only">
        {activeView && (
          <>
            <h2>
              {activeView.categoryTitle}: {activeView.project.title}
            </h2>
            <p>{activeView.project.description}</p>
            {activeView.project.techStack.length > 0 && <p>Built with {activeView.project.techStack.join(', ')}.</p>}
            {projectLinks(activeView.project).map((l, i) => (
              <p key={l.url}>
                Press {i + 1} for {l.label}.
              </p>
            ))}
            <p>Press E or Escape to close.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
