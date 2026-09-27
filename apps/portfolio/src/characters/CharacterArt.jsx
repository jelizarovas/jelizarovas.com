import React, { Component, createContext, Suspense, useContext } from 'react';
import { characterUsage } from './usage';
import PortfolioCharacter from './PortfolioCharacter';

// The default adapter plays exported Posecraft scenes; callers can override it.
// Existing artwork remains the loading and error fallback.
export const CharacterRendererContext = createContext(null);

class ArtworkBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function CharacterArt({ scene, activity, variant = 'section' }) {
  const Renderer = useContext(CharacterRendererContext);
  const source = characterUsage[scene];
  const prefix = variant === 'studio' ? 'studio-character' : 'section-wwwzard';
  const fallback = <>
    <img className={`${prefix}-motion`} src={source.motion} alt="" aria-hidden="true" />
    <img className={`${prefix}-still`} src={source.still} alt="" aria-hidden="true" />
  </>;
  if (!Renderer) return <PortfolioCharacter scene={scene} activity={activity || source.activity} variant={variant} />;
  return <ArtworkBoundary key={scene} fallback={fallback}>
    <Suspense fallback={fallback}>
      <Renderer character="wwwzard" scene={scene} activity={activity || source.activity} />
    </Suspense>
  </ArtworkBoundary>;
}
