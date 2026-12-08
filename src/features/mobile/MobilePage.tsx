import { useEffect, useState } from 'react';
import { content } from '../../content/loadContent';
import type { Project } from '../../content/types';
import { imageOrArt } from '../../shared/art';
import { projectLinks } from '../../shared/projectLinks';
import { youtubeEmbedUrl, youtubeId } from '../../shared/youtube';
import './mobile.css';

/**
 * /mobile: the whole portfolio as one quiet scrolling page (layout M3). Built
 * for phones, works at any width. Each project is a row you tap to open.
 */
export function MobilePage() {
  const { about, categories } = content;
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${about.name} · Projects`;
  }, [about.name]);

  const contact = [
    { label: 'Email', href: `mailto:${about.contact.email}` },
    { label: 'LinkedIn', href: about.contact.linkedin },
    { label: 'Resume', href: about.contact.resume },
  ].filter((c) => c.href && !c.href.endsWith(':')); // hide ones not filled in yet

  return (
    <div className="m3-page">
      <div className="m3-moss" aria-hidden="true" />
      <main className="m3">
        <header className="m3-head">
          <h1>{about.name}</h1>
          <p>{about.bio}</p>
          <a className="m3-pill" href="/live">
            Live projects →
          </a>
        </header>

        {categories.map((cat) => (
          <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
            <h2 id={`cat-${cat.id}`}>{cat.title}</h2>
            <ul>
              {cat.projects.map((project, i) => {
                const id = `${cat.id}-${i}`;
                return (
                  <li key={id}>
                    <ProjectEntry
                      id={id}
                      project={project}
                      picture={imageOrArt(project.image, cat.theme, i)}
                      open={open === id}
                      onToggle={() => setOpen(open === id ? null : id)}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <footer className="m3-foot">
          <h2>Say hi</h2>
          {contact.map((c) => (
            <a key={c.label} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
              {c.label} →
            </a>
          ))}
          <p className="m3-note">On a computer? Visit the home page to walk through these projects as a game.</p>
        </footer>
      </main>
    </div>
  );
}

function ProjectDetails({ id, project, picture }: { id: string; project: Project; picture: string }) {
  const video = youtubeId(project.video);
  const links = projectLinks(project);
  return (
    <div id={id} className="m3-open">
      {video ? (
        <iframe
          className="m3-media"
          src={youtubeEmbedUrl(video)}
          title={`${project.title} video`}
          allow="autoplay; encrypted-media; picture-in-picture"
          loading="lazy"
        />
      ) : (
        <img className="m3-media" src={picture} alt={`${project.title} screenshot`} loading="lazy" />
      )}
      <p>{project.description}</p>
      {links.length > 0 && (
        <div className="m3-links">
          {links.map((l) => (
            <a key={l.url} className="m3-btn" href={l.url} target="_blank" rel="noopener noreferrer">
              {l.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** A project row and, when open, its details. Also used by the admin's preview. */
export function ProjectEntry({
  id,
  project,
  picture,
  open,
  onToggle,
}: {
  id: string;
  project: Project;
  picture: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <button className="m3-row" aria-expanded={open} aria-controls={`p-${id}`} onClick={onToggle}>
        <img src={picture} alt="" width={64} height={64} loading="lazy" />
        <span className="m3-row-text">
          <span className="m3-title">{project.title}</span>
          <span className="m3-tech">{project.techStack.join(' · ')}</span>
        </span>
        <span className="m3-chev" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open && <ProjectDetails id={`p-${id}`} project={project} picture={picture} />}
    </>
  );
}
