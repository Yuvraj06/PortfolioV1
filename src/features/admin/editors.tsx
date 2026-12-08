import { useState } from 'react';
import type { AboutContent, Category, LiveProject, Project, ScreenFormat } from '../../content/types';
import { HALLWAY_THEMES } from '../../shared/themes';
import { youtubeId } from '../../shared/youtube';
import { Field, ImageField, Segmented, TagsField, TextArea, TextField, UploadButton } from './fields';

const THEME_NAMES: Record<string, string> = { workshop: 'Workshop (robots, gears)', server: 'Server (rune stones)', arcade: 'Arcade (cabinets)' };

export function ProfileEditor({ about, onChange }: { about: AboutContent; onChange: (a: AboutContent) => void }) {
  const contact = about.contact;
  const isPdf = contact.resume.startsWith('/media/') && contact.resume.endsWith('.pdf');
  const [resumeMode, setResumeMode] = useState<'link' | 'pdf'>(isPdf ? 'pdf' : 'link');
  const setContact = (patch: Partial<typeof contact>) => onChange({ ...about, contact: { ...contact, ...patch } });
  return (
    <>
      <h2 className="ad-h">Profile &amp; contact</h2>
      <TextField label="Name" value={about.name} onChange={(name) => onChange({ ...about, name })} />
      <TextArea label="Bio" rows={6} value={about.bio} onChange={(bio) => onChange({ ...about, bio })} />
      <TextField label="Email" type="email" value={contact.email} onChange={(email) => setContact({ email })} />
      <TextField label="LinkedIn" type="url" value={contact.linkedin} placeholder="https://www.linkedin.com/in/…" onChange={(linkedin) => setContact({ linkedin })} />
      <Segmented
        label="Resume"
        value={resumeMode}
        options={[
          { value: 'pdf', label: 'Upload a PDF' },
          { value: 'link', label: 'Link' },
        ]}
        onChange={setResumeMode}
      />
      {resumeMode === 'link' ? (
        <TextField
          label="Resume link"
          type="url"
          value={isPdf ? '' : contact.resume}
          placeholder="https://… (leave empty to hide)"
          onChange={(resume) => setContact({ resume })}
        />
      ) : (
        <Field label="Resume PDF" hint={isPdf ? 'Uploaded. Upload again to replace it.' : 'Up to 15 MB.'}>
          <div className="ad-row">
            {isPdf && (
              <a className="ad-btn" href={contact.resume} target="_blank" rel="noopener noreferrer">
                Open current PDF ↗
              </a>
            )}
            <UploadButton accept="application/pdf" label={isPdf ? 'Replace PDF' : 'Upload PDF'} onUploaded={(resume) => setContact({ resume })} />
          </div>
        </Field>
      )}
    </>
  );
}

export function RoomEditor({ room, onChange, onDelete }: { room: Category; onChange: (c: Category) => void; onDelete?: () => void }) {
  return (
    <>
      <h2 className="ad-h">Room</h2>
      <TextField label="Room name" value={room.title} onChange={(title) => onChange({ ...room, title })} />
      <Field label="Look">
        <select className="ad-in" value={room.theme ?? 'workshop'} onChange={(e) => onChange({ ...room, theme: e.target.value })}>
          {HALLWAY_THEMES.map((t) => (
            <option key={t} value={t}>
              {THEME_NAMES[t] ?? t}
            </option>
          ))}
        </select>
      </Field>
      <p className="ad-hint">Pick a project in the list to edit it, or add one with + Project.</p>
      {onDelete && (
        <button type="button" className="ad-btn ad-danger" onClick={onDelete}>
          Delete this room
        </button>
      )}
    </>
  );
}

export function ProjectEditor({ project, onChange, onDelete }: { project: Project; onChange: (p: Project) => void; onDelete: () => void }) {
  const set = (patch: Partial<Project>) => onChange({ ...project, ...patch });
  const videoOk = !!youtubeId(project.video);
  const format: ScreenFormat = project.screen ?? (project.video && !project.image ? 'video' : project.image ? 'image' : 'title');
  return (
    <>
      <div className="ad-head">
        <h2 className="ad-h">{project.title || 'New project'}</h2>
        <button type="button" className="ad-btn ad-danger" onClick={onDelete}>
          Delete
        </button>
      </div>
      <TextField label="Title" value={project.title} onChange={(title) => set({ title })} />
      <TextArea label="Description" value={project.description} onChange={(description) => set({ description })} />
      <TagsField label="Tech" value={project.techStack} onChange={(techStack) => set({ techStack })} />
      <div className="ad-two">
        <TextField label="GitHub" type="url" value={project.links.github ?? ''} placeholder="https://github.com/…" onChange={(github) => set({ links: { ...project.links, github: github || undefined } })} />
        <TextField label="Live demo" type="url" value={project.links.demo ?? ''} placeholder="https://…" onChange={(demo) => set({ links: { ...project.links, demo: demo || undefined } })} />
      </div>
      <ImageField label="Picture" noneLabel="None" value={project.image} onChange={(image) => set({ image, screen: !image && project.screen === 'image' ? undefined : project.screen })} />
      <TextField
        label="YouTube video"
        type="url"
        value={project.video ?? ''}
        placeholder="https://www.youtube.com/watch?v=…"
        hint={project.video && !videoOk ? "That doesn't look like a YouTube link." : 'Plays muted and looping.'}
        onChange={(video) => set({ video: video || undefined, screen: !video && project.screen === 'video' ? undefined : project.screen })}
      />
      <Segmented<ScreenFormat>
        label="In-game screen shows"
        value={format}
        options={[
          { value: 'title', label: 'Title card' },
          { value: 'image', label: 'Picture', disabled: project.image ? undefined : 'Add a picture first' },
          { value: 'video', label: 'Video', disabled: videoOk ? undefined : 'Add a YouTube link first' },
        ]}
        onChange={(screen) => set({ screen })}
      />
    </>
  );
}

export function LiveEditor({ project, onChange, onDelete }: { project: LiveProject; onChange: (p: LiveProject) => void; onDelete: () => void }) {
  return (
    <>
      <div className="ad-head">
        <h2 className="ad-h">{project.title || 'New live project'}</h2>
        <button type="button" className="ad-btn ad-danger" onClick={onDelete}>
          Delete
        </button>
      </div>
      <TextField label="Title" value={project.title} onChange={(title) => onChange({ ...project, title })} />
      <TextField label="Link" type="url" value={project.url} placeholder="https://…" onChange={(url) => onChange({ ...project, url })} />
      <ImageField label="Picture" noneLabel="None (shows the name)" value={project.image} onChange={(image) => onChange({ ...project, image })} />
    </>
  );
}
