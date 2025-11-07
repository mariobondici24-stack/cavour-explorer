import React from 'react';
import { useLocation } from 'react-router-dom';

const ShowVideo = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const videoName = params.get('video');
  
  // URL del video basato sul nome ricevuto dal QR code
  const videoSrc = videoName ? `https://francescor65.sg-host.com/wp-content/uploads/2025/02/${videoName}` : '';

  return (
    <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', zIndex: 1000 }}>
      <h2>Video Sovrapposto</h2>
      {videoSrc ? (
        <video src={videoSrc} width="320" height="180" controls autoPlay loop style={{ background: 'transparent' }}></video>
      ) : (
        <p>Errore: nessun video trovato.</p>
      )}
    </div>
  );
};

export default ShowVideo;
