import React, { useState, useEffect } from 'react';
import { useAudio } from './AudioContext';

const Playlist = () => {
  const [tracks, setTracks] = useState([]); // Stato per i brani della playlist
  const { registerAudio } = useAudio();

  useEffect(() => {
    // Aggiunge un parametro dinamico per evitare la cache
    const timestamp = new Date().getTime();
    fetch(`/assets/data/playlist.json?t=${timestamp}`)
      .then(response => {
        if (!response.ok) {
          throw new Error('Errore nel caricamento della playlist');
        }
        return response.json();
      })
      .then(data => setTracks(data))
      .catch(error => console.error(error));
  }, []);

  return (
    <div className="playlist-container">
      <h2>Playlist</h2>
      {tracks.map((track, index) => (
        <div key={index} className="track">
          <h5>{track.title}</h5>
          <audio controls onPlay={(e) => registerAudio(e.target)}>
            <source src={track.url} type="audio/mp3" />
            Il tuo browser non supporta l'elemento audio.
          </audio>
        </div>
      ))}
    </div>
  );
};

export default Playlist;
