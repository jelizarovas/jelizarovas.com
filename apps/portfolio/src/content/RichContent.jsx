import React, { useEffect, useRef, useState } from 'react';
import { HiPlay } from 'react-icons/hi';
import { splitRichContent } from './rich-segments';
import './rich-content.css';

// Story and case-study bodies. The HTML was sanitized and highlighted at build time
// (core/ukis/rich-content.js); `<pf-embed>` markers become the allowlisted components below.
export default function RichContent({ html, className = '' }) {
  const root = useRef(null);
  useEffect(() => {
    // Autoplaying clips hold still for visitors who ask for reduced motion.
    if (!root.current || !matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const video of root.current.querySelectorAll('video[autoplay]')) {
      video.removeAttribute('autoplay'); video.pause(); video.controls = true;
    }
  }, [html]);
  if (!html) return null;
  return <div ref={root} className={`rich-content ${className}`}>
    {splitRichContent(html).map((segment, index) => segment.type === 'youtube'
      ? <YouTubeEmbed key={index} {...segment} />
      : <div key={index} className="rich-content-html" dangerouslySetInnerHTML={{ __html: segment.html }} />)}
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
  return <button type="button" className="rich-youtube is-facade" onClick={() => setPlaying(true)} aria-label={`Play video: ${label}`}>
    {poster && <img src={poster} alt="" loading="lazy" decoding="async" />}
    <span className="rich-youtube-play" aria-hidden="true"><HiPlay /></span>
    <span className="rich-youtube-title">{label}</span>
    <span className="rich-youtube-note">Plays from YouTube</span>
  </button>;
}
