import { useCallback, useEffect, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { GameEvent, gameEvents, startGame } from './game/gameEvents';
import { ProjectModal } from './components/ProjectModal';
import { TitleScreen } from './features/title';
import { content } from './content/loadContent';
import type { Project } from './content/types';

interface ProjectViewPayload {
  project: Project;
  categoryTitle: string;
  accent?: string;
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
    const onProjectView = (payload: ProjectViewPayload) => setActiveView(payload);
    gameEvents.on(GameEvent.ProjectView, onProjectView);
    return () => {
      gameEvents.off(GameEvent.ProjectView, onProjectView);
    };
  }, []);

  const handlePlay = useCallback(() => setPlaying(true), []);

  const closeModal = () => {
    setActiveView(null);
    gameEvents.emit(GameEvent.ModalClosed);
  };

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
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 13,
            textDecoration: 'none',
            borderRadius: 4,
            border: '1px solid rgba(255, 255, 255, 0.3)',
          }}
        >
          Skip to full portfolio →
        </a>
      )}
      {activeView && (
        <ProjectModal
          project={activeView.project}
          categoryTitle={activeView.categoryTitle}
          accent={activeView.accent}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default App;
