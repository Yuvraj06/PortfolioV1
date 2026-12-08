import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SiteLinks } from '../../content/types';
import { TITLE_ZOOM, TITLE_ZOOM_MS } from '../../game/gameEvents';
import { PixelText } from './PixelText';

interface TitleScreenProps {
  links: SiteLinks;
  /** Desktop with a keyboard: shows Play. Otherwise only the links. */
  canPlay: boolean;
  /** Play chosen: the game camera should start zooming in now. */
  onZoomStart: () => void;
  /** Zoom finished: remove the title screen. */
  onPlay: () => void;
}

interface MenuItem {
  label: string;
  /** Screen-reader text. */
  name: string;
  href?: string;
  play?: boolean;
}

/**
 * Lettering sizes as a share of the TV screen's height (cqh), so the whole menu
 * scales with the TV in any window size or shape instead of getting clipped.
 */
const SIZE = { logo: '14cqh', menu: '6.4cqh', hint: '4.6cqh' };

const COLORS = {
  logo: '#ffe7a8',
  logoShadow: '#c8553d',
  text: '#f4f1e8',
  active: '#ffcf5a',
  dim: '#8f97a8',
};

/**
 * Arcade-style attract screen on a CRT: scanlines, curved glass, flicker and
 * colour fringing. Choosing Play zooms into the tube and hands over to the game.
 */
export function TitleScreen({ links, canPlay, onZoomStart, onPlay }: TitleScreenProps) {
  const items = useMemo<MenuItem[]>(
    () => [
      ...(canPlay ? [{ label: 'PLAY', name: 'Play the portfolio game', play: true }] : []),
      { label: 'PORTFOLIO', name: 'Open the regular portfolio site', href: links.portfolio },
      { label: 'LIVE PROJECTS', name: 'Open my live projects', href: links.liveProjects },
    ],
    [canPlay, links],
  );
  const [selected, setSelected] = useState(0);
  const [zooming, setZooming] = useState(false);
  const [done, setDone] = useState(false);

  const activate = useCallback(
    (item: MenuItem) => {
      if (item.play) {
        if (zooming) return;
        setZooming(true);
        onZoomStart();
        window.setTimeout(() => setDone(true), TITLE_ZOOM_MS);
        window.setTimeout(onPlay, TITLE_ZOOM_MS + 300);
      } else if (item.href) {
        window.location.href = item.href;
      }
    },
    [onPlay, onZoomStart, zooming],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (zooming) return;
      if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setSelected((s) => (s + 1) % items.length);
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setSelected((s) => (s - 1 + items.length) % items.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate(items[selected]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activate, items, selected, zooming]);

  return (
    <div
      className={`title-root${zooming ? ' is-zooming' : ''}${done ? ' is-done' : ''}`}
      style={{ ['--tv-scale' as string]: TITLE_ZOOM, ['--zoom-ms' as string]: `${TITLE_ZOOM_MS}ms` }}
    >
      <div className="crt">
        <div className={`crt-screen${canPlay ? '' : ' no-game'}`}>
          {canPlay && <div className="crt-dim" aria-hidden="true" />}
          <div className="crt-content">
            <h1 className="title-logo ca" aria-label="Yuvraj Bakshi">
              <PixelText text="YUVRAJ" cell={8} height={SIZE.logo} color={COLORS.logo} shadow={COLORS.logoShadow} />
              <PixelText text="BAKSHI" cell={8} height={SIZE.logo} color={COLORS.logo} shadow={COLORS.logoShadow} />
            </h1>

            <nav aria-label="Main menu">
              <ul className="title-menu">
                {items.map((item, i) => {
                  const active = i === selected;
                  const inner = (
                    <span className="title-item">
                      <span className="title-pointer">
                        {active && <PixelText text=">" cell={4} height={SIZE.menu} color={COLORS.active} />}
                      </span>
                      <PixelText text={item.label} cell={4} height={SIZE.menu} color={active ? COLORS.active : COLORS.text} />
                    </span>
                  );
                  return (
                    <li key={item.label} onMouseEnter={() => setSelected(i)}>
                      {item.play ? (
                        <button type="button" className="title-link ca-soft" aria-label={item.name} onClick={() => activate(item)}>
                          {inner}
                        </button>
                      ) : (
                        <a className="title-link ca-soft" href={item.href} aria-label={item.name}>
                          {inner}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="title-hint blink" aria-hidden="true">
              <PixelText text={canPlay ? '- PRESS ENTER -' : '- TAP TO SELECT -'} cell={3} height={SIZE.hint} color={COLORS.dim} />
            </div>
            {!canPlay && (
              <p className="title-note">The game needs a keyboard. Open this page on a computer to play.</p>
            )}
          </div>
          <div className="crt-scanlines" aria-hidden="true" />
          <div className="crt-roll" aria-hidden="true" />
          <div className="crt-glass" aria-hidden="true" />
          <div className="crt-power top" aria-hidden="true" />
          <div className="crt-power bottom" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
