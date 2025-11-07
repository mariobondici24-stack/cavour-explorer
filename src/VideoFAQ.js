import React, { useState, useEffect } from 'react';

const VideoFAQ = () => {
  const [videoUrl, setVideoUrl] = useState('');
  const [showVideo, setShowVideo] = useState(false);
  const [videoHeight, setVideoHeight] = useState('auto');

  useEffect(() => {
    const updateVideoHeight = () => {
      const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
      const footerHeight = document.querySelector('.footer-menu')?.offsetHeight || 0;
      const availableHeight = window.innerHeight - headerHeight - footerHeight - 30; // Sottrae 30 px per il margine
      setVideoHeight(`${availableHeight}px`);
    };

    // Calcola l'altezza iniziale
    updateVideoHeight();

    // Aggiungi un listener per ridimensionare la finestra
    window.addEventListener('resize', updateVideoHeight);

    // Pulisci il listener al demontaggio
    return () => window.removeEventListener('resize', updateVideoHeight);
  }, []);

  const handleDropdownChange = (e) => {
    setVideoUrl(e.target.value);
    setShowVideo(true);
  };

  const closeVideo = () => {
    setShowVideo(false);
    setVideoUrl('');
  };

  return (
    <div id="faq-page-container">
      {!showVideo ? (
        <div id="dropdown-container">
          <select id="faq-dropdown" onChange={handleDropdownChange} defaultValue="">
            <option value="" disabled>Seleziona una domanda</option>
            <option value="https://francescor65.sg-host.com/wp-content/uploads/2024/07/storia-la-mia-formazione.mp4">Domanda 1</option>
            <option value="https://francescor65.sg-host.com/wp-content/uploads/2024/07/storia-la-mia-formazione.mp4">Domanda 2</option>
            <option value="https://francescor65.sg-host.com/wp-content/uploads/2024/07/storia-la-mia-formazione.mp4">Domanda 3</option>
            {/* Aggiungi altre domande come necessario */}
          </select>
        </div>
      ) : (
        <div id="video-container">
          <button onClick={closeVideo} id="close-video-button">Chiudi Video</button>
          <video id="faq-video" controls autoPlay style={{ height: videoHeight }}>
            <source src={videoUrl} type="video/mp4" />
            Il tuo browser non supporta il tag video.
          </video>
        </div>
      )}
    </div>
  );
};

export default VideoFAQ;
