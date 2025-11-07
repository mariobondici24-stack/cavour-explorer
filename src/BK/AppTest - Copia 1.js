import React, { useState } from 'react';
import AdvancedPlayer from './AdvancedPlayer';
import './AppTest.css';

const AppTest = () => {
  const track = {
    title: "Inno di Mameli",
    url: "/assets/audio/inno-di-mameli.mp3", // Percorso locale
    lyrics: "/assets/lyrics/inno-di-mameli.lrc", // Percorso locale
    description: "L'inno nazionale italiano scritto da Goffredo Mameli.",
    image: "/assets/images/inno-di-mameli.jpg", // Percorso dell'immagine
  };

  const [isFullScreen, setIsFullScreen] = useState(false); // Gestione schermo intero

  return (
    <div className={`music-player ${isFullScreen ? 'fullscreen' : ''}`}>
      {/* Box di introduzione: visibile solo quando NON siamo a schermo intero */}
      {!isFullScreen && (
        <div className="intro-box">
          {/* Immagine rappresentativa */}
          <img
            src={track.image}
            alt={track.title}
            className="track-image"
          />
          <h2>{track.title}</h2>
          <p>{track.description || 'Informazioni sul brano...'}</p>
        </div>
      )}

      {/* Box delle parole sincronizzate */}
      <div className={`lyrics-box ${isFullScreen ? 'lyrics-fullscreen' : ''}`}>
        <div className="lyrics-header">
          <h3>Riproduci brano</h3>
        </div>
        <AdvancedPlayer track={track} />
      </div>
    </div>
  );
};

export default AppTest;
