import React, { Component, createContext, Suspense, useContext } from 'react';
import { characterUsage } from './usage';
import PortfolioCharacter from './PortfolioCharacter';
import ScenePoster from './ScenePoster';
import { posterMarkup } from './posters';

// The default adapter plays exported Posecraft scenes; callers can override it.
// The scene's first-frame poster is the loading and error fallback.
export const CharacterRendererContext = createContext(null);

class ArtworkBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function CharacterArt({ scene, activity }) {
  const Renderer = useContext(CharacterRendererContext);
  const source = characterUsage[scene];
  if (!Renderer) return <PortfolioCharacter scene={scene} activity={activity || source.activity} />;
  const fallback = <ScenePoster markup={posterMarkup(scene)} />;
  return <ArtworkBoundary key={scene} fallback={fallback}>
    <Suspense fallback={fallback}>
      <Renderer character="wwwzard" scene={scene} activity={activity || source.activity} />
    </Suspense>
  </ArtworkBoundary>;
}
