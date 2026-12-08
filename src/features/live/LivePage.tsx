import { useEffect } from 'react';
import { content } from '../../content/loadContent';
import type { LiveProject } from '../../content/types';
import { resolveImage } from '../../shared/art';
import './live.css';

/**
 * /live: projects that are online, as big square stone cards (layout L2).
 * A card shows its picture in the stone's window; without one, the rune
 * stone and the project's name.
 */
export function LivePage() {
  const { about, live } = content;

  useEffect(() => {
    document.title = `${about.name} · Live projects`;
  }, [about.name]);

  return (
    <div className="l2-page">
      <main className="l2">
        <a className="l2-back" href="/">
          ← Home
        </a>
        <h1>Live projects</h1>
        <p className="l2-sub">Things I've built that you can use right now.</p>

        {live.length === 0 ? (
          <p className="l2-empty">Nothing live just yet. Check back soon.</p>
        ) : (
          <ul className="l2-grid">
            {live.map((p) => (
              <li key={p.url}>
                <LiveCard project={p} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

/** One stone card. Also used by the admin's preview, so it always matches the real page. */
export function LiveCard({ project }: { project: LiveProject }) {
  const picture = resolveImage(project.image);
  return (
    <a className={`l2-card${picture ? '' : ' l2-card--name'}`} href={project.url} target="_blank" rel="noopener noreferrer">
      <span className="l2-win">
        {picture ? (
          <img src={picture} alt="" loading="lazy" />
        ) : (
          <>
            <img className="l2-rune" src="/sprites/mossy/surface/stone.png" alt="" />
            <span className="l2-win-name">{project.title}</span>
          </>
        )}
      </span>
      {picture && <span className="l2-name">{project.title}</span>}
    </a>
  );
}
