import { useEffect, useRef } from 'react';
import type { Project } from '../content/types';

interface ProjectModalProps {
  project: Project;
  categoryTitle: string;
  /** The hallway's accent colour, so the panel matches the room it opened from. */
  accent?: string;
  onClose: () => void;
}

// 8-point spacing scale, one radius, one mono heading font.
const SPACE = (n: number) => n * 8;
const RADIUS = 4;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

const isRealLink = (href?: string): href is string => !!href && href !== '#';

export function ProjectModal({ project, categoryTitle, accent = '#8ab4ff', onClose }: ProjectModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const links = [
    { label: 'GitHub', href: project.links.github },
    { label: 'Live demo', href: project.links.demo },
  ].filter((l): l is { label: string; href: string } => isRealLink(l.href));

  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        zIndex: 10,
        animation: 'modal-in 180ms ease-out',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0e1116',
          color: '#e8eaee',
          width: 'min(560px, 92vw)',
          maxHeight: '84vh',
          overflowY: 'auto',
          borderRadius: RADIUS,
          border: `2px solid ${accent}`,
          boxShadow: `0 0 0 4px #000, 0 ${SPACE(2)}px ${SPACE(6)}px rgba(0,0,0,0.6)`,
          padding: SPACE(3),
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: SPACE(2) }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: accent }}>
              {categoryTitle}
            </div>
            <h2 id="project-title" style={{ fontFamily: MONO, fontSize: 20, lineHeight: 1.3, margin: `${SPACE(1)}px 0 0` }}>
              {project.title}
            </h2>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            className="modal-btn"
            style={{
              background: 'transparent',
              border: '1px solid #3a3f4a',
              color: '#e8eaee',
              borderRadius: RADIUS,
              padding: `${SPACE(0.5)}px ${SPACE(1.5)}px`,
              cursor: 'pointer',
              flexShrink: 0,
              fontFamily: MONO,
            }}
          >
            Esc
          </button>
        </div>

        {project.image && (
          <img
            src={project.image}
            alt=""
            style={{
              display: 'block',
              width: '100%',
              marginTop: SPACE(2),
              borderRadius: RADIUS,
              imageRendering: 'auto',
            }}
          />
        )}

        <p style={{ margin: `${SPACE(2)}px 0`, fontSize: 15, lineHeight: 1.6, color: '#c3c8d2' }}>{project.description}</p>

        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: SPACE(1), margin: 0, padding: 0, listStyle: 'none' }}>
          {project.techStack.map((tech) => (
            <li
              key={tech}
              style={{
                fontFamily: MONO,
                fontSize: 12,
                border: '1px solid #3a3f4a',
                padding: `${SPACE(0.5)}px ${SPACE(1)}px`,
                borderRadius: RADIUS,
              }}
            >
              {tech}
            </li>
          ))}
        </ul>

        {links.length > 0 && (
          <div style={{ display: 'flex', gap: SPACE(2), marginTop: SPACE(3) }}>
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-btn"
                style={{
                  fontFamily: MONO,
                  fontSize: 13,
                  color: '#0e1116',
                  background: accent,
                  textDecoration: 'none',
                  padding: `${SPACE(1)}px ${SPACE(2)}px`,
                  borderRadius: RADIUS,
                }}
              >
                {l.label} →
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
