// AudioPlaylist.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AudioPlaylist = () => {
  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);

  useEffect(() => {
    const fetchMediaFiles = async () => {
      try {
        const response = await axios.get('https://mysite.local/wp-json/wp/v2/media?media_type=audio');
        setTracks(response.data); // Questo conterrà i tuoi file audio
      } catch (error) {
        console.error('Errore nel recupero dei file audio:', error);
      }
    };

    fetchMediaFiles();
  }, []);

  const playTrack = (audioUrl) => {
    setCurrentTrack(audioUrl);
  };

  return (
    <div>
      {tracks.map((track, index) => (
        <div key={track.id}>
          <button onClick={() => playTrack(track.source_url)}>{track.title.rendered}</button>
        </div>
      ))}

      {currentTrack && (
        <audio controls autoPlay>
          <source src={currentTrack} type="audio/mpeg" />
          Il tuo browser non supporta l'elemento audio.
        </audio>
      )}
    </div>
  );
};

export default AudioPlaylist;
