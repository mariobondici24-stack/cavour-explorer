import React, { createContext, useRef, useContext } from 'react';

const AudioContext = createContext();

export const AudioProvider = ({ children }) => {
  const audioRef = useRef(null);

  const registerAudio = (audioElement) => {
    if (audioRef.current && audioRef.current !== audioElement) {
      audioRef.current.pause();
    }
    audioRef.current = audioElement;
  };

  return (
    <AudioContext.Provider value={{ registerAudio }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  return useContext(AudioContext);
};
