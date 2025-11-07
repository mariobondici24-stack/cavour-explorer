import React, { useRef, useState, useEffect } from 'react';

const AdvancedPlayer = ({ track }) => {
  const [lyrics, setLyrics] = useState([]); // Array di parole con timestamp
  const [currentLine, setCurrentLine] = useState(''); // Linea attuale
  const audioRef = useRef(null); // Riferimento all'elemento audio

  // Funzione per caricare e analizzare il file .lrc
  const loadLyrics = async (lyricsUrl) => {
    try {
      const response = await fetch(lyricsUrl);
      const text = await response.text();
      const parsedLyrics = parseLRC(text);
      setLyrics(parsedLyrics);
    } catch (error) {
      console.error('Errore nel caricamento del file .lrc:', error);
    }
  };

  // Funzione per analizzare il file .lrc
  const parseLRC = (lrcText) => {
    return lrcText
      .split('\n')
      .map((line) => {
        const match = line.match(/\[(\d+):(\d+\.\d+)\](.+)/);
        if (match) {
          const minutes = parseInt(match[1], 10);
          const seconds = parseFloat(match[2]);
          return { time: minutes * 60 + seconds, text: match[3].trim() };
        }
        return null;
      })
      .filter((line) => line !== null);
  };

  // Sincronizza il testo con l'audio
  const handleTimeUpdate = () => {
    const time = audioRef.current.currentTime;
    const line = lyrics.find(
      (lyric, index) =>
        time >= lyric.time &&
        (index === lyrics.length - 1 || time < lyrics[index + 1].time)
    );
    if (line) {
      setCurrentLine(line.text);
    }
  };

  useEffect(() => {
    if (track.lyrics) {
      loadLyrics(track.lyrics);
    }
  }, [track]);

  return (
    <div className="lyrics-container">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        src={track.url}
        controls
      >
        Il tuo browser non supporta l'elemento audio.
      </audio>
      <div className="lyrics-display">
        <p>{currentLine || 'Avvia il brano per seguire le parole'}</p>
      </div>
    </div>
  );
};

export default AdvancedPlayer;
