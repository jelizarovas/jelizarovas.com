import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { HiPlay } from 'react-icons/hi';
import { InputControl, Pressable, TextareaControl, reducedMotion, stepNav, tabKey } from '../../vendor/jel-ui.js';
import { decodeBase64Utf8, sandboxDocument, splitRichContent } from './rich-segments';
import { getTheme, subscribeTheme } from '../theme';
import { submitCareerRequest } from '../career.js';
import './rich-content.css';

// Story and case-study bodies. The HTML was sanitized and highlighted at build time
// (core/ukis/rich-content.js); `<pf-embed>` markers become the allowlisted components below.
// `context` (the story or project title) labels messages sent from a contact-form block.
export default function RichContent({ html, className = '', context = '' }) {
  const root = useRef(null);
  const segments = useMemo(() => (html ? splitRichContent(html) : []), [html]);
  useEffect(() => {
    // Autoplaying clips hold still for visitors who ask for reduced motion.
    if (!root.current || !reducedMotion()) return;
    for (const video of root.current.querySelectorAll('video[autoplay]')) {
      video.removeAttribute('autoplay'); video.pause(); video.controls = true;
    }
  }, [html]);
  if (!html) return null;
  return <div ref={root} className={`rich-content ${className}`}>
    {segments.map((segment, index) => {
      if (segment.type === 'youtube') return <YouTubeEmbed key={index} {...segment} />;
      if (segment.type === 'widget') return <WidgetBlock key={index} {...segment} context={context} />;
      if (segment.type === 'sandbox') return <SandboxBlock key={index} {...segment} />;
      return <div key={index} className="rich-content-html" dangerouslySetInnerHTML={{ __html: segment.html }} />;
    })}
  </div>;
}

// Nothing loads from YouTube until the visitor presses play; then the privacy-enhanced player.
function YouTubeEmbed({ id, title, start, poster }) {
  const [playing, setPlaying] = useState(false);
  const label = title || 'YouTube video';
  if (playing) {
    const query = new URLSearchParams({ autoplay: '1', rel: '0', ...(start ? { start } : {}) });
    return <div className="rich-youtube">
      <iframe src={`https://www.youtube-nocookie.com/embed/${id}?${query}`} title={label}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    </div>;
  }
  return <Pressable className="rich-youtube is-facade" onClick={() => setPlaying(true)} aria-label={`Play video: ${label}`}>
    {poster && <img src={poster} alt="" loading="lazy" decoding="async" />}
    <span className="rich-youtube-play" aria-hidden="true"><HiPlay /></span>
    <span className="rich-youtube-title">{label}</span>
    <span className="rich-youtube-note">Plays from YouTube</span>
  </Pressable>;
}

// Custom author code runs only in an opaque-origin sandbox (scripts, nothing else: no
// same-origin, forms, popups or navigation) with a no-network policy inside it.
function SandboxBlock({ code, title, height }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');
  const source = useMemo(() => {
    const body = decodeBase64Utf8(code);
    return body ? sandboxDocument(body, { title: title || 'Interactive section', theme }) : '';
  }, [code, title, theme]);
  if (!source) return null;
  return <figure className="rich-block rich-sandbox">
    {title && <figcaption>{title}</figcaption>}
    <iframe title={title || 'Interactive section'} sandbox="allow-scripts" referrerPolicy="no-referrer" loading="lazy"
      srcDoc={source} style={{ height: `${height}px` }} />
  </figure>;
}

function WidgetBlock({ widget, title, props, context }) {
  const Widget = { counter: CounterWidget, comparison: ComparisonWidget, tabs: TabsWidget, 'contact-form': ContactFormWidget }[widget];
  if (!Widget) return null;
  return <section className={`rich-block rich-widget rich-widget-${widget}`} aria-label={title || undefined}>
    {title && <h3 className="rich-block-title">{title}</h3>}
    <Widget {...props} context={context} />
  </section>;
}

const text = value => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const finite = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

function CounterWidget({ label, unit, initial, step, min, max }) {
  const low = finite(min, 0), high = Math.max(low, finite(max, 100)), by = Math.abs(finite(step, 1)) || 1;
  const start = Math.min(high, Math.max(low, finite(initial, low)));
  const [value, setValue] = useState(start);
  const set = next => setValue(Math.min(high, Math.max(low, Math.round(next * 1000) / 1000)));
  return <div className="rich-counter">
    {label && <span className="rich-counter-label">{text(label)}</span>}
    <output className="rich-counter-value" aria-live="polite">{value}{unit ? <small> {text(unit)}</small> : null}</output>
    <div className="rich-counter-controls">
      <Pressable onClick={() => set(value - by)} disabled={value <= low} aria-label={`Decrease by ${by}`}>−{by}</Pressable>
      <Pressable onClick={() => setValue(start)}>Reset</Pressable>
      <Pressable className="is-primary" onClick={() => set(value + by)} disabled={value >= high} aria-label={`Increase by ${by}`}>+{by}</Pressable>
    </div>
  </div>;
}

function ComparisonWidget({ beforeLabel, afterLabel, items }) {
  return <div className="rich-comparison">
    {(Array.isArray(items) ? items : []).map((item, index) => <div key={index} className="rich-comparison-row">
      <span className="rich-comparison-label">{text(item?.label)}</span>
      <span className="rich-comparison-before"><small>{text(beforeLabel) || 'Before'}</small>{text(item?.before)}</span>
      <span className="rich-comparison-after"><small>{text(afterLabel) || 'After'}</small>{text(item?.after)}</span>
      {item?.delta && <span className="rich-comparison-delta">{text(item.delta)}</span>}
    </div>)}
  </div>;
}

function TabsWidget({ tabs }) {
  const list = Array.isArray(tabs) ? tabs : [];
  const [active, setActive] = useState(0);
  const id = useId();
  const keyDown = event => {
    const action = tabKey(event);
    if (!action) return;
    event.preventDefault();
    const next = stepNav(action.move, active, list.length);
    setActive(next);
    event.currentTarget.parentElement.children[next]?.focus();
  };
  if (!list.length) return null;
  return <div className="rich-tabs">
    <div role="tablist" className="rich-tabs-list">
      {list.map((tab, index) => <Pressable key={index} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel`}
        aria-selected={index === active} tabIndex={index === active ? 0 : -1} onClick={() => setActive(index)} onKeyDown={keyDown}>{text(tab?.label)}</Pressable>)}
    </div>
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`} className="rich-tabs-panel">{text(list[active]?.body)}</div>
  </div>;
}

// A real message to the site's contact inbox (Ukis careerSubmitContact): the name and
// email/phone fields map to the contact fields; everything else goes into the message.
function ContactFormWidget({ description, submitLabel, successMessage, fields, context }) {
  const list = (Array.isArray(fields) ? fields : []).filter(field => field?.name && field?.label);
  const [values, setValues] = useState({});
  const [state, setState] = useState({ saving: false, sent: false, error: '' });
  const id = useId();
  const submit = async event => {
    event.preventDefault();
    if (state.saving) return;
    const contactField = list.find(field => ['email', 'tel'].includes(field.type)) || list.find(field => /email|phone|contact/i.test(field.name));
    const nameField = list.find(field => /^name$|full.?name|your.?name/i.test(field.name));
    const rest = list.filter(field => field !== contactField && field !== nameField && (values[field.name] || '').trim());
    // careerSubmitContact limits: name 120, contactInfo 254, message 3000, subject 500.
    const message = rest.map(field => (rest.length > 1 ? `${field.label}: ${values[field.name].trim()}` : values[field.name].trim()))
      .join('\n\n').slice(0, 3000);
    setState({ saving: true, sent: false, error: '' });
    try {
      await submitCareerRequest('contact', {
        name: (values[nameField?.name] || '').trim().slice(0, 120), contactInfo: (values[contactField?.name] || '').trim().slice(0, 254),
        company: '', message, ...(context ? { subject: `Re: ${context}`.slice(0, 500) } : {}), website: values.website || ''
      });
      setState({ saving: false, sent: true, error: '' });
      setValues({});
    } catch (error) {
      setState({ saving: false, sent: false, error: error.message || 'Your message could not be sent.' });
    }
  };
  if (!list.length) return null;
  if (state.sent) return <p className="rich-form-success" role="status">{text(successMessage) || 'Thanks, your message was sent.'}</p>;
  return <form className="rich-form" onSubmit={submit}>
    {description && <p className="rich-form-description">{text(description)}</p>}
    {list.map(field => {
      const props = { id: `${id}-${field.name}`, name: field.name, required: field.required === true, placeholder: text(field.placeholder), value: values[field.name] || '', onChange: event => setValues(current => ({ ...current, [field.name]: event.target.value })) };
      return <label key={field.name} htmlFor={props.id}>
        <span>{text(field.label)}{field.required ? '' : ' (optional)'}</span>
        {field.type === 'textarea' ? <TextareaControl rows={4} maxLength={4000} {...props} /> : <InputControl type={['email', 'tel'].includes(field.type) ? field.type : 'text'} maxLength={300} {...props} />}
      </label>;
    })}
    {/* Spam trap, as on the contact page. */}
    <input className="rich-form-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={values.website || ''} onChange={event => setValues(current => ({ ...current, website: event.target.value }))} />
    {state.error && <p className="rich-form-error" role="alert">{state.error}</p>}
    <Pressable type="submit" disabled={state.saving}>{state.saving ? 'Sending…' : text(submitLabel) || 'Send'}</Pressable>
  </form>;
}
