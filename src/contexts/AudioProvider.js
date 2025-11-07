// src/contexts/AudioProvider.js
import React, { createContext, useContext, useEffect } from 'react';

// Contesto audio, utile per gestire la riproduzione concorrente
const AudioContext = createContext();

// Hook per accedere al contesto
export const useAudio = () => useContext(AudioContext);

// Provider che intercetta eventi "play" e mette in pausa tutti gli altri audio
const AudioProvider = ({ children }) => {
  useEffect(() => {
    const handleAudioPlay = event => {
      const audios = Array.from(document.getElementsByTagName('audio'));
      audios.forEach(a => {
        if (a !== event.target) a.pause();
      });
    };

    document.addEventListener('play', handleAudioPlay, true);
    return () => {
      document.removeEventListener('play', handleAudioPlay, true);
    };
  }, []);

  return (
    <AudioContext.Provider value={{ /* futura estensibilità */ }}>
      {children}
    </AudioContext.Provider>
  );
};

export default AudioProvider;
