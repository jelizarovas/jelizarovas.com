import React, {memo} from 'react';
import './posters.css';

// Inline, not <img>: the poster's theme comes from the page's data-theme. The
// markup is a build-time export of our own scene files (posters/README.md).
export default memo(function ScenePoster({markup}) {
  if (!markup) return null;
  return <div className="character-poster" aria-hidden="true" dangerouslySetInnerHTML={{__html: markup}}/>;
});
