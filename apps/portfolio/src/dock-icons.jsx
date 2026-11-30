import React from 'react';

// Both light and dark icons are stacked so toggling theme crossfades cleanly
// in lockstep with the site's CSS theme transition without any image flash.
export function DockNavIcon({ name }) {
  return (
    <i className="dock-custom-icon" aria-hidden="true">
      <img
        className="dock-custom-icon-light"
        src={`/images/dock/light/${name}.webp`}
        alt=""
        draggable="false"
      />
      <img
        className="dock-custom-icon-dark"
        src={`/images/dock/dark/${name}.webp`}
        alt=""
        draggable="false"
      />
    </i>
  );
}
