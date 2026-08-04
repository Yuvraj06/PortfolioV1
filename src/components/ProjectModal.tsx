import { useEffect } from 'react';
import type { Project } from '../content/types';

interface ProjectModalProps {
  project: Project;
  categoryTitle: string;
  onClose: () => void;
}

export function ProjectModal({ project, categoryTitle, onClose }: ProjectModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        zIndex: 10,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#1c1c22',
          color: '#fff',
          width: 'min(500px, 90vw)',
          maxHeight: '80vh',
          overflowY: 'auto',
          borderRadius: 8,
          border: '2px solid #444',
          padding: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: '#8ab4ff' }}>
              {categoryTitle}
            </div>
            <h2 style={{ margin: '4px 0 0' }}>{project.title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: '1px solid #666',
              color: '#fff',
              borderRadius: 4,
              padding: '4px 10px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: '16px 0', lineHeight: 1.5, color: '#ccc' }}>{project.description}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {project.techStack.map((tech) => (
            <span
              key={tech}
              style={{ fontSize: 12, background: '#333', padding: '2px 8px', borderRadius: 12 }}
            >
              {tech}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          {project.links.github && (
            <a href={project.links.github} style={{ color: '#8ab4ff' }}>
              GitHub
            </a>
          )}
          {project.links.demo && (
            <a href={project.links.demo} style={{ color: '#8ab4ff' }}>
              Demo
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
