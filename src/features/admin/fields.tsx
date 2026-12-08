import { useId, useRef, useState, type ReactNode } from 'react';
import { ART_KEYS, artUrl, resolveImage } from '../../shared/art';
import { api, ApiError } from './api';

export function Field({ label, hint, children, id }: { label: string; hint?: string; children: ReactNode; id?: string }) {
  return (
    <div className="ad-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="ad-hint">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  type?: 'text' | 'url' | 'email';
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} id={id}>
      <input id={id} className="ad-in" type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function TextArea({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  const id = useId();
  return (
    <Field label={label} id={id}>
      <textarea id={id} className="ad-in" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/** Tech tags: type and press Enter or comma; Backspace on empty removes the last one. */
export function TagsField({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const add = () => {
    const tag = draft.trim().replace(/,$/, '');
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft('');
  };
  return (
    <Field label={label} hint="Press Enter after each one." id={id}>
      <div className="ad-tags">
        {value.map((t) => (
          <span key={t} className="ad-tag">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}>
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          placeholder={value.length ? '' : 'e.g. React'}
          onChange={(e) => (e.target.value.endsWith(',') ? (setDraft(e.target.value), add()) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={add}
        />
      </div>
    </Field>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="ad-field" role="radiogroup" aria-label={label}>
      <span className="ad-label">{label}</span>
      <div className="ad-seg">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={value === o.value ? 'on' : ''}
            disabled={!!o.disabled}
            title={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Uploads one file; shows progress and errors in place. */
export function UploadButton({ accept, label, onUploaded }: { accept: string; label: string; onUploaded: (url: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  return (
    <span className="ad-upload">
      <button type="button" className="ad-btn" disabled={state.busy} onClick={() => input.current?.click()}>
        {state.busy ? 'Uploading…' : label}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setState({ busy: true });
          try {
            const { url } = await api.upload(file);
            onUploaded(url);
            setState({ busy: false });
          } catch (err) {
            setState({ busy: false, error: err instanceof ApiError ? err.message : 'Upload failed.' });
          }
        }}
      />
      {state.error && <span className="ad-error-inline">{state.error}</span>}
    </span>
  );
}

/** Picture: none, an uploaded image, or one of the built-in room pictures. */
export function ImageField({ label, value, onChange, noneLabel }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void; noneLabel: string }) {
  const current = resolveImage(value);
  return (
    <div className="ad-field">
      <span className="ad-label">{label}</span>
      <div className="ad-pick">
        <button type="button" className={`ad-pick-none${!value ? ' on' : ''}`} onClick={() => onChange(undefined)} aria-pressed={!value}>
          {noneLabel}
        </button>
        {value && !value.startsWith('art:') && current && (
          <button type="button" className="on" aria-pressed="true" title="Your upload">
            <img src={current} alt="Uploaded picture" />
          </button>
        )}
        {ART_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={value === `art:${key}` ? 'on' : ''}
            aria-pressed={value === `art:${key}`}
            title={`Built-in: ${key}`}
            onClick={() => onChange(`art:${key}`)}
          >
            <img src={artUrl(key)} alt={`Built-in ${key}`} loading="lazy" />
          </button>
        ))}
      </div>
      <UploadButton accept="image/png,image/jpeg,image/webp,image/gif" label="Upload a picture" onUploaded={(url) => onChange(url)} />
    </div>
  );
}
