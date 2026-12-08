import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Category, LiveProject, PortfolioContent, Project } from '../../content/types';
import { validateContent } from '../../content/validate';
import { resolveImage, imageOrArt } from '../../shared/art';
import { api, ApiError } from './api';
import { LiveEditor, ProfileEditor, ProjectEditor, RoomEditor } from './editors';
import { History } from './History';
import { Preview } from './Preview';
import './admin.css';

type Selection =
  | { section: 'profile' }
  | { section: 'live'; item: number | null }
  | { section: 'room'; room: number; item: number | null };

type Status = { kind: 'loading' } | { kind: 'error'; status: number; message: string } | { kind: 'ready' };

const NEW_PROJECT: Project = { title: 'New project', description: '', techStack: [], links: {} };
const NEW_LIVE: LiveProject = { title: 'New live project', url: 'https://' };

/**
 * /admin: edit everything the site shows. Sections on the left, the list in
 * the middle, the editor, and a live preview of the selected item on the
 * right. Nothing is published until Save.
 */
export function AdminPage() {
  const [status, setStatus] = useState<Status>({ kind: 'loading' });
  const [draft, setDraft] = useState<PortfolioContent | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sel, setSel] = useState<Selection>({ section: 'profile' });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string; problems?: string[] } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const dirty = !!draft && JSON.stringify(draft) !== savedJson;

  const load = useCallback(async () => {
    setStatus({ kind: 'loading' });
    try {
      const data = await api.load();
      setDraft(data.content);
      setSavedJson(JSON.stringify(data.content));
      setUpdatedAt(data.updatedAt);
      setStatus({ kind: 'ready' });
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, 'Could not load.');
      setStatus({ kind: 'error', status: e.status, message: e.message });
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.append(robots);
    void load();
    return () => robots.remove();
  }, [load]);

  const save = useCallback(async () => {
    if (!draft || saving) return;
    const check = validateContent(draft);
    if (!check.ok) {
      setNotice({ tone: 'error', text: 'Some fields need fixing before saving.', problems: check.errors });
      return;
    }
    setSaving(true);
    try {
      const data = await api.save(check.content, updatedAt);
      setDraft(data.content);
      setSavedJson(JSON.stringify(data.content));
      setUpdatedAt(data.updatedAt);
      setNotice({ tone: 'ok', text: 'Saved. The site shows it on the next page load.' });
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, 'Save failed.');
      setNotice({ tone: 'error', text: e.message, problems: e.problems });
    } finally {
      setSaving(false);
    }
  }, [draft, saving, updatedAt]);

  // Cmd/Ctrl+S saves; leaving with unsaved changes asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [save, dirty]);

  // Notices fade after a while (errors stay until dismissed).
  useEffect(() => {
    if (notice?.tone !== 'ok') return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const update = (fn: (c: PortfolioContent) => PortfolioContent) => setDraft((d) => (d ? fn(d) : d));

  if (status.kind !== 'ready' || !draft) return <AdminGate status={status} onRetry={load} />;

  const room = sel.section === 'room' ? draft.categories[sel.room] : null;
  const setRoom = (i: number, fn: (c: Category) => Category) =>
    update((c) => ({ ...c, categories: c.categories.map((r, j) => (j === i ? fn(r) : r)) }));

  return (
    <div className="ad">
      <header className="ad-bar">
        <span className="ad-logo">Admin</span>
        <span className="ad-muted">{draft.about.name}</span>
        <span className="ad-spacer" />
        {dirty ? (
          <span className="ad-status">
            <span className="ad-dot" aria-hidden="true" /> Unsaved changes
          </span>
        ) : (
          <span className="ad-status ad-muted">{updatedAt ? `Saved ${new Date(updatedAt).toLocaleString()}` : 'Not saved yet'}</span>
        )}
        <button type="button" className="ad-btn" onClick={() => setHistoryOpen(true)}>
          History
        </button>
        <a className="ad-btn" href="/" target="_blank" rel="noopener noreferrer">
          View site ↗
        </a>
        <button type="button" className="ad-btn ad-primary" disabled={!dirty || saving} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          className="ad-btn"
          onClick={async () => {
            if (dirty && !window.confirm('You have unsaved changes. Log out anyway?')) return;
            await api.logout().catch(() => undefined);
            setDraft(null);
            setSavedJson('');
            setStatus({ kind: 'error', status: 401, message: '' });
          }}
        >
          Log out
        </button>
      </header>

      {notice && (
        <div className={`ad-notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          <div>
            <strong>{notice.text}</strong>
            {notice.problems && notice.problems.length > 0 && (
              <ul>
                {notice.problems.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" className="ad-x" aria-label="Dismiss" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}

      <div className={`ad-body${sel.section === 'profile' ? ' no-list' : ''}`}>
        <nav className="ad-nav" aria-label="Sections">
          <span className="ad-grp">Site</span>
          <NavLink on={sel.section === 'profile'} onClick={() => setSel({ section: 'profile' })}>
            Profile &amp; contact
          </NavLink>
          <NavLink on={sel.section === 'live'} onClick={() => setSel({ section: 'live', item: null })}>
            Live projects <span className="ad-count">{draft.live.length}</span>
          </NavLink>
          <span className="ad-grp">Rooms</span>
          {draft.categories.map((c, i) => (
            <NavLink key={c.id} on={sel.section === 'room' && sel.room === i} onClick={() => setSel({ section: 'room', room: i, item: null })}>
              {c.title} <span className="ad-count">{c.projects.length}</span>
            </NavLink>
          ))}
          <button
            type="button"
            className="ad-nav-add"
            onClick={() => {
              const n = draft.categories.length + 1;
              const id = `room-${Date.now().toString(36)}`;
              update((c) => ({ ...c, categories: [...c.categories, { id, pipeId: id, title: `Room ${n}`, theme: 'workshop', projects: [] }] }));
              setSel({ section: 'room', room: draft.categories.length, item: null });
            }}
          >
            + New room
          </button>
        </nav>

        {sel.section === 'room' && room && (
          <ItemList
            title={room.title}
            addLabel="+ Project"
            items={room.projects.map((p, i) => ({
              title: p.title,
              sub: describeProject(p),
              picture: imageOrArt(p.image, room.theme, i),
            }))}
            selected={sel.item}
            onSelect={(item) => setSel({ ...sel, item })}
            onAdd={() => {
              setRoom(sel.room, (r) => ({ ...r, projects: [...r.projects, { ...NEW_PROJECT }] }));
              setSel({ ...sel, item: room.projects.length });
            }}
            onMove={(from, to) => {
              setRoom(sel.room, (r) => ({ ...r, projects: move(r.projects, from, to) }));
              if (sel.item === from) setSel({ ...sel, item: to });
            }}
          />
        )}
        {sel.section === 'live' && (
          <ItemList
            title="Live projects"
            addLabel="+ Live project"
            items={draft.live.map((p) => ({ title: p.title, sub: p.url, picture: resolveImage(p.image) }))}
            selected={sel.item}
            onSelect={(item) => setSel({ section: 'live', item })}
            onAdd={() => {
              update((c) => ({ ...c, live: [...c.live, { ...NEW_LIVE }] }));
              setSel({ section: 'live', item: draft.live.length });
            }}
            onMove={(from, to) => {
              update((c) => ({ ...c, live: move(c.live, from, to) }));
              if (sel.item === from) setSel({ section: 'live', item: to });
            }}
          />
        )}

        <main className="ad-editor">
          {sel.section === 'profile' && <ProfileEditor about={draft.about} onChange={(about) => update((c) => ({ ...c, about }))} />}
          {sel.section === 'room' && room && sel.item === null && (
            <RoomEditor
              room={room}
              onChange={(r) => setRoom(sel.room, () => r)}
              onDelete={
                draft.categories.length > 1
                  ? () => {
                      if (!window.confirm(`Delete the room "${room.title}" and its ${room.projects.length} project(s)? You can undo with History until you save again.`)) return;
                      update((c) => ({ ...c, categories: c.categories.filter((_, j) => j !== sel.room) }));
                      setSel({ section: 'profile' });
                    }
                  : undefined
              }
            />
          )}
          {sel.section === 'room' && room && sel.item !== null && room.projects[sel.item] && (
            <ProjectEditor
              project={room.projects[sel.item]}
              onChange={(p) => setRoom(sel.room, (r) => ({ ...r, projects: r.projects.map((q, j) => (j === sel.item ? p : q)) }))}
              onDelete={() => {
                if (!window.confirm(`Delete "${room.projects[sel.item!].title}"?`)) return;
                setRoom(sel.room, (r) => ({ ...r, projects: r.projects.filter((_, j) => j !== sel.item) }));
                setSel({ ...sel, item: null });
              }}
            />
          )}
          {sel.section === 'live' && sel.item === null && (
            <p className="ad-empty">{draft.live.length ? 'Pick a live project to edit it.' : 'No live projects yet. Add one with + Live project.'}</p>
          )}
          {sel.section === 'live' && sel.item !== null && draft.live[sel.item] && (
            <LiveEditor
              project={draft.live[sel.item]}
              onChange={(p) => update((c) => ({ ...c, live: c.live.map((q, j) => (j === sel.item ? p : q)) }))}
              onDelete={() => {
                if (!window.confirm(`Delete "${draft.live[sel.item!].title}"?`)) return;
                update((c) => ({ ...c, live: c.live.filter((_, j) => j !== sel.item) }));
                setSel({ section: 'live', item: null });
              }}
            />
          )}
        </main>

        <PreviewFor draft={draft} sel={sel} />
      </div>

      {historyOpen && (
        <History
          onClose={() => setHistoryOpen(false)}
          onRestore={(content, savedAt) => {
            setDraft(content);
            setSel({ section: 'profile' });
            setHistoryOpen(false);
            setNotice({ tone: 'ok', text: `Loaded the version from before ${new Date(savedAt).toLocaleString()}. Save to make it live.` });
          }}
        />
      )}
    </div>
  );
}

function PreviewFor({ draft, sel }: { draft: PortfolioContent; sel: Selection }) {
  const preview = useMemo(() => {
    if (sel.section === 'profile') return <Preview kind="profile" about={draft.about} />;
    if (sel.section === 'live' && sel.item !== null && draft.live[sel.item]) return <Preview kind="live" project={draft.live[sel.item]} />;
    if (sel.section === 'room' && sel.item !== null) {
      const room = draft.categories[sel.room];
      const project = room?.projects[sel.item];
      if (room && project) return <Preview kind="project" project={project} room={room} index={sel.item} />;
    }
    return (
      <aside className="ad-preview">
        <p className="ad-empty">Select something to see how it looks.</p>
      </aside>
    );
  }, [draft, sel]);
  return preview;
}

function NavLink({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={`ad-nav-link${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={onClick}>
      {children}
    </button>
  );
}

/** The middle column: items with drag (or the arrow buttons) to reorder. */
function ItemList({
  title,
  addLabel,
  items,
  selected,
  onSelect,
  onAdd,
  onMove,
}: {
  title: string;
  addLabel: string;
  items: { title: string; sub: string; picture: string | null }[];
  selected: number | null;
  onSelect: (i: number | null) => void;
  onAdd: () => void;
  onMove: (from: number, to: number) => void;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  return (
    <section className="ad-list" aria-label={title}>
      <div className="ad-list-head">
        <button type="button" className="ad-list-title" onClick={() => onSelect(null)} title="Settings for this section">
          {title}
        </button>
        <button type="button" className="ad-btn" onClick={onAdd}>
          {addLabel}
        </button>
      </div>
      <ol>
        {items.map((it, i) => (
          <li
            key={`${i}-${it.title}`}
            draggable
            onDragStart={() => setDragging(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragging !== null && dragging !== i) onMove(dragging, i);
              setDragging(null);
            }}
            onDragEnd={() => setDragging(null)}
            className={`ad-item${selected === i ? ' on' : ''}${dragging === i ? ' dragging' : ''}`}
          >
            <span className="ad-handle" aria-hidden="true">
              ⋮⋮
            </span>
            <button type="button" className="ad-item-main" onClick={() => onSelect(i)} aria-current={selected === i ? 'true' : undefined}>
              {it.picture ? <img src={it.picture} alt="" /> : <span className="ad-item-noimg" aria-hidden="true" />}
              <span className="ad-item-text">
                <span className="ad-item-title">{it.title || 'Untitled'}</span>
                <span className="ad-item-sub">{it.sub}</span>
              </span>
            </button>
            <span className="ad-item-move">
              <button type="button" aria-label={`Move ${it.title} up`} disabled={i === 0} onClick={() => onMove(i, i - 1)}>
                ▴
              </button>
              <button type="button" aria-label={`Move ${it.title} down`} disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)}>
                ▾
              </button>
            </span>
          </li>
        ))}
      </ol>
      {items.length === 0 && <p className="ad-empty">Nothing here yet.</p>}
    </section>
  );
}

/** Shown while loading, when signed out (just a password box), or when the API isn't reachable. */
function AdminGate({ status, onRetry }: { status: Status; onRetry: () => void }) {
  if (status.kind === 'loading') {
    return (
      <div className="ad-gate" aria-busy="true">
        <div className="ad-skeleton" />
        <div className="ad-skeleton short" />
      </div>
    );
  }
  if (status.kind === 'error' && status.status === 401) return <PasswordGate onSignedIn={onRetry} />;
  return (
    <div className="ad-gate">
      <h1>Can't open the admin</h1>
      <p>{status.kind === 'error' ? status.message : ''}</p>
      <button type="button" className="ad-btn ad-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** A blank page with one password box. The check happens on the server only. */
function PasswordGate({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      className="ad-gate"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!password || busy) return;
        setBusy(true);
        setError('');
        try {
          await api.login(password);
          setPassword('');
          onSignedIn();
        } catch (err) {
          setError(err instanceof ApiError ? err.message : 'Could not sign in.');
          setBusy(false);
        }
      }}
    >
      <label htmlFor="ad-password" className="sr-only">
        Password
      </label>
      <input
        id="ad-password"
        className="ad-in ad-password"
        type="password"
        autoComplete="current-password"
        autoFocus
        value={password}
        disabled={busy}
        aria-invalid={!!error}
        aria-describedby={error ? 'ad-password-error' : undefined}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && (
        <p id="ad-password-error" className="ad-error-inline" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function describeProject(p: Project) {
  const links = [p.links.github, p.links.demo].filter((u) => u && u !== '#').length;
  const shows = p.screen ?? (p.video && !p.image ? 'video' : p.image ? 'image' : 'title');
  const label = shows === 'video' ? 'Video' : shows === 'image' ? 'Picture' : 'Title card';
  return `${label} · ${links} link${links === 1 ? '' : 's'}`;
}

function move<T>(list: T[], from: number, to: number): T[] {
  const out = [...list];
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}
