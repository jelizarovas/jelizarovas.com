import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './placement-tuner.css';

// Dev-only (open any page with ?tune, ?tune=0 to stop): scroll on Wwwzard to resize him,
// drag to move him, then Save. The dev server writes wwwzard-placement.json, which the
// production build reads; nothing here ships. Values are rem: width, x (right), y (down).
const round = value => Math.round(value * 100) / 100;
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const phoneQuery = '(max-width: 767px)';

export default function PlacementTuner({ section, placement, targetRef }) {
  const [breakpoint, setBreakpoint] = useState(() => (matchMedia(phoneQuery).matches ? 'mobile' : 'desktop'));
  const [value, setValue] = useState(placement[breakpoint]);
  const [status, setStatus] = useState('');
  const overlay = useRef(null), drag = useRef(null), live = useRef(value);
  live.current = value;

  useEffect(() => {
    const media = matchMedia(phoneQuery);
    const change = () => setBreakpoint(media.matches ? 'mobile' : 'desktop');
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  // Saved file or breakpoint changed: start from what the page now uses.
  useEffect(() => { setValue(placement[breakpoint]); }, [placement, breakpoint]);

  // Apply live, on the same custom properties the stylesheet reads.
  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    const suffix = breakpoint === 'mobile' ? 'm' : 'd';
    target.style.setProperty(`--ww-${suffix}w`, `${value.width}rem`);
    target.style.setProperty(`--ww-${suffix}x`, `${value.x}rem`);
    target.style.setProperty(`--ww-${suffix}y`, `${value.y}rem`);
  }, [value, breakpoint, targetRef]);

  useEffect(() => {
    const element = overlay.current;
    const onWheel = event => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      setValue(current => ({ ...current, width: round(Math.min(40, Math.max(4, current.width * factor))) }));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);

  const pointerDown = event => {
    event.preventDefault();
    try { overlay.current.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
    drag.current = { x: event.clientX, y: event.clientY, start: live.current };
  };
  const pointerMove = event => {
    if (!drag.current) return;
    const rem = remPx(), { x, y, start } = drag.current;
    setValue({ ...start, x: round(start.x + (event.clientX - x) / rem), y: round(start.y + (event.clientY - y) / rem) });
  };
  const pointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    void save();
  };
  const resize = factor => setValue(current => ({ ...current, width: round(Math.min(40, Math.max(4, current.width * factor))) }));

  // Saves by itself a moment after each change, so a reload never loses a placement.
  useEffect(() => {
    const saved = placement[breakpoint];
    if (value.width === saved.width && value.x === saved.x && value.y === saved.y) {
      setStatus(current => (current === 'Unsaved…' ? '' : current));
      return undefined;
    }
    setStatus('Unsaved…');
    const timer = setTimeout(() => { if (!drag.current) void save(); }, 700);
    return () => clearTimeout(timer);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setStatus('Saving…');
    try {
      const response = await fetch('/__wwwzard-placement', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, breakpoint, ...live.current })
      });
      setStatus(response.ok ? 'Saved ✓' : `Save failed (${response.status})`);
    } catch {
      setStatus('Save failed');
    }
  };

  return <>
    <div ref={overlay} className="placement-tuner-target" title="Scroll to resize, drag to move"
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} />
    {/* Portalled: Wwwzard's box is transformed, which would trap a fixed panel inside it. */}
    {createPortal(<div className="placement-tuner-panel" role="group" aria-label="Wwwzard placement">
      <strong>{section} · {breakpoint}</strong>
      <span>w {value.width} · x {value.x} · y {value.y} rem</span>
      <span className="placement-tuner-actions">
        <button type="button" onClick={() => resize(1 / 1.05)} aria-label="Smaller">−</button>
        <button type="button" onClick={() => resize(1.05)} aria-label="Bigger">+</button>
        <button type="button" onClick={() => setValue(placement[breakpoint])}>Reset</button>
        <button type="button" className="is-primary" onClick={save}>Save</button>
        
      </span>
      {status && <em>{status}</em>}
    </div>, document.body)}
  </>;
}
