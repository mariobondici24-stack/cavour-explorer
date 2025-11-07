// src/components/ARPreviewModal.jsx
import React from 'react';

export default function ARPreviewModal({ src, onClose }) {
  // una funzione per scaricare l'immagine
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = 'snapshot.png';
    a.click();
  };

  // Web Share API, se disponibile
  const handleShare = async () => {
    if (navigator.canShare && navigator.canShare({ files: [] })) {
      try {
        const blob = await (await fetch(src)).blob();
        const file = new File([blob], 'snapshot.png', { type: blob.type });
        await navigator.share({
          files: [file],
          title: 'AR Snapshot',
          text: 'Guarda che occhiali!',
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      alert('Condivisione non supportata su questo dispositivo.');
    }
  };

  return (
    <div className="ar-modal-overlay" onClick={onClose}>
      <div className="ar-modal" onClick={e => e.stopPropagation()}>
        <button className="ar-modal-close" onClick={onClose}>✕</button>
        <img src={src} alt="AR Snapshot" className="ar-snapshot" />
        <div className="ar-modal-controls">
          <button onClick={handleDownload}>Download</button>
          <button onClick={handleShare}>Share</button>
        </div>
      </div>
    </div>
  );
}
