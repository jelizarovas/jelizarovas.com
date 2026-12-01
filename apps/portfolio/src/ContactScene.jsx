import React from 'react';
import CharacterArt from './characters/CharacterArt';

// The exported scene owns the character, plant and window as one composition.
export default function ContactScene({ activity = 'ready' }) {
  return <div className="contact-scene" data-merge-art="">
    <div className="studio-wwwzard" data-character-activity={activity}>
      <CharacterArt scene="contact" activity={activity} />
    </div>
  </div>;
}