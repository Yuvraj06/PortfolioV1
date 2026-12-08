import { useEffect, useRef, useState } from 'react';
import type { PortfolioContent } from '../../content/types';
import { api, ApiError } from './api';

/**
 * Earlier saved versions. Restoring loads one into the editor; it only goes
 * live after Save (so restoring can itself be undone).
 */
export function History({ onClose, onRestore }: { onClose: () => void; onRestore: (content: PortfolioContent, savedAt: string) => void }) {
  const [list, setList] = useState<{ id: number; savedAt: string }[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    api
      .revisions()
      .then(setList)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load history.'));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="ad-modal-back" onClick={onClose}>
      <div className="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-history-title" onClick={(e) => e.stopPropagation()}>
        <div className="ad-head">
          <h2 id="ad-history-title" className="ad-h">
            History
          </h2>
          <button ref={closeBtn} type="button" className="ad-btn" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="ad-hint">Each save keeps the version before it (the last 50). Restoring loads it here; Save to make it live.</p>
        {error && <p className="ad-error-inline">{error}</p>}
        {!list && !error && <div className="ad-skeleton" />}
        {list && list.length === 0 && <p className="ad-empty">No earlier versions yet. They appear after your second save.</p>}
        {list && list.length > 0 && (
          <ol className="ad-history">
            {list.map((r) => (
              <li key={r.id}>
                <span>As it was before {new Date(r.savedAt).toLocaleString()}</span>
                <button
                  type="button"
                  className="ad-btn"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy(r.id);
                    try {
                      const v = await api.revision(r.id);
                      onRestore(v.content, v.savedAt);
                    } catch (e) {
                      setError(e instanceof ApiError ? e.message : 'Could not load that version.');
                      setBusy(null);
                    }
                  }}
                >
                  {busy === r.id ? 'Loading…' : 'Restore'}
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
