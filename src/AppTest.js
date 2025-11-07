import React, { useState } from 'react';
import './AppTest.css';
import AdvancedPlayer from './AdvancedPlayer';

const AppTest = () => {
  const [currentTrack, setCurrentTrack] = useState(null);

  const tracks = [
    {
      id: 1,
      title: 'Inno di Mameli',
      url: '/assets/audio/inno-di-mameli.mp3', // Percorso locale
      lyrics: '/assets/lyrics/inno-di-mameli.lrc', // Percorso locale
      description: "L'inno nazionale italiano scritto da Goffredo Mameli.",
      image: '/assets/images/inno-di-mameli.jpg',
    },
    { id: 2, title: 'Addio mia bella addio', image: '/assets/images/brano2.jpg' },
    { id: 3, title: 'O giovani ardenti', image: '/assets/images/brano3.jpg' },
    { id: 4, title: 'La bella Gigogin', image: '/assets/images/brano4.jpg' },
	{ id: 5, title: 'Garibaldina', image: '/assets/images/brano5.jpg' },
	{ id: 6, title: 'Grido siculo', image: '/assets/images/brano6.jpg' },
	{ id: 7, title: 'Inno a Pio IX', image: '/assets/images/brano7.jpg' },
	{ id: 8, title: 'Inno di Garibaldi', image: '/assets/images/brano8.jpg' },
    // Aggiungi altri brani qui
  ];

  // Funzione per tornare alla schermata principale
  const goBack = () => {
    setCurrentTrack(null);
  };

  return (
    <div className="app-test">
      {/* Seleziona la vista da mostrare */}
      {currentTrack ? (
        // Vista dettaglio brano
        <div className="track-detail">
          <button onClick={goBack} className="back-button">Indietro</button>
          <h2>{currentTrack.title}</h2>
          <img src={currentTrack.image} alt={currentTrack.title} className="track-image" />
          <p>{currentTrack.description}</p>
          {currentTrack.url && <AdvancedPlayer track={currentTrack} />}
        </div>
      ) : (
        // Vista della playlist
        <div className="playlist">
          <h1>Seleziona un Brano</h1>
          <div className="playlist-grid">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="track"
                onClick={() => setCurrentTrack(track)}
              >
                <img src={track.image} alt={track.title} className="track-thumbnail" />
                <p>{track.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AppTest;
