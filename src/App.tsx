import { useEffect, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { GameEvent, gameEvents } from './game/gameEvents';
import { ProjectModal } from './components/ProjectModal';
import type { Project } from './content/types';

interface ProjectViewPayload {
  project: Project;
  categoryTitle: string;
}

function App() {
  const [activeView, setActiveView] = useState<ProjectViewPayload | null>(null);

  useEffect(() => {
    const onProjectView = (payload: ProjectViewPayload) => setActiveView(payload);
    gameEvents.on(GameEvent.ProjectView, onProjectView);
    return () => {
      gameEvents.off(GameEvent.ProjectView, onProjectView);
    };
  }, []);

  const closeModal = () => {
    setActiveView(null);
    gameEvents.emit(GameEvent.ModalClosed);
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <PhaserGame />
      <a
        href="/resume"
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          padding: '8px 14px',
          background: 'rgba(0, 0, 0, 0.7)',
          color: '#fff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: 14,
          textDecoration: 'none',
          borderRadius: 4,
          border: '1px solid rgba(255, 255, 255, 0.3)',
        }}
      >
        Skip to full portfolio →
      </a>
      {activeView && (
        <ProjectModal
          project={activeView.project}
          categoryTitle={activeView.categoryTitle}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default App;
