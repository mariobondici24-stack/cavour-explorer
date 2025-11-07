import React, { useRef, useState, useEffect } from 'react';

const AdvancedPlayer = ({ track }) => {
  const [currentTime, setCurrentTime] = useState(0); // Tempo corrente dell'audio
  const [lyrics, setLyrics] = useState([]); // Array con le righe del file .lrc
  const [currentLine, setCurrentLine] = useState(''); // Testo sincronizzato attuale
  const audioRef = useRef(null); // Riferimento all'elemento audio

  // Funzione per caricare e analizzare il file .lrc
  const loadLyrics = async (lyricsUrl) => {
    try {
      const response = await fetch(lyricsUrl);
      const text = await response.text();
      const parsedLyrics = parseLRC(text); // Analizza il contenuto del file .lrc
      setLyrics(parsedLyrics);
    } catch (error) {
      console.error('Errore nel caricamento dei sottotitoli:', error);
    }
  };

  // Funzione per analizzare il file .lrc
  const parseLRC = (lrcText) => {
    return lrcText
      .split('\n')
      .map((line) => {
        const match = line.match(/\[(\d+):(\d+\.\d+)\](.+)/); // Esempio: [00:10.00]Testo
        if (match) {
          const minutes = parseInt(match[1], 10);
          const seconds = parseFloat(match[2]);
          return {
            time: minutes * 60 + seconds,
            text: match[3].trim(),
          };
        }
        return null;
      })
      .filter((line) => line !== null);
  };

  // Funzione per aggiornare il tempo corrente e il testo sincronizzato
  const handleTimeUpdate = () => {
    const time = audioRef.current.currentTime;
    setCurrentTime(time);

    // Trova la riga corretta basata sul tempo corrente
    const line = lyrics.find(
      (lyric, index) =>
        time >= lyric.time &&
        (index === lyrics.length - 1 || time < lyrics[index + 1].time)
    );
    if (line) {
      setCurrentLine(line.text);
    }
  };

  // Effetto per caricare i sottotitoli all'avvio
  useEffect(() => {
    if (track.lyrics) {
      loadLyrics(track.lyrics);
    }
  }, [track]);

  return (
    <div className="advanced-player">
      <h3>{track.title}</h3>
      <audio
        ref={audioRef}
        controls
        onTimeUpdate={handleTimeUpdate}
      >
        <source src={track.url} type="audio/mp3" />
        Il tuo browser non supporta l'elemento audio.
      </audio>
      <div className="lyrics-display">
        <p>{currentLine || 'Testo non disponibile'}</p>
      </div>
    </div>
  );
};

export default AdvancedPlayer;
