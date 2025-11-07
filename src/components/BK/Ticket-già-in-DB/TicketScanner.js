// src/components/TicketScanner.js
import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/library';

function TicketScanner({ onScanSuccess, onError }) {
  const videoRef = useRef(null);
  const codeReader = useRef(null);
  const [streamStarted, setStreamStarted] = useState(false);

  useEffect(() => {
    let stream;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s;
        const video = videoRef.current;
        if (!video) {
          onError(new Error('Video element non disponibile'));
          return;
        }
        video.srcObject = stream;
        video.setAttribute('playsinline', true);
        video.muted = true;
        video.play();

        // Avviamo la preview non appena parte il video
        const onPlaying = () => {
          setStreamStarted(true);

          // Inizializziamo il decoder e lo facciamo girare continuamente
          codeReader.current = new BrowserMultiFormatReader();

          codeReader.current.decodeContinuously(
            /* videoElement */ video,
            (result, err) => {
              if (result) {
                const value = result.getText();
                codeReader.current.reset();
                onScanSuccess(value);
              }
              // err è spesso NotFoundException: lo ignoriamo
            }
          );

          video.removeEventListener('playing', onPlaying);
        };

        video.addEventListener('playing', onPlaying);
      })
      .catch((err) => {
        onError(err);
      });

    return () => {
      if (codeReader.current) codeReader.current.reset();
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [onScanSuccess, onError]);

  return (
    <div style={{ textAlign: 'center' }}>
      <video
        ref={videoRef}
        style={{
          width: '100%',
          maxWidth: 360,
          height: 'auto',
          borderRadius: 8,
          backgroundColor: '#000',
          objectFit: 'cover',
        }}
        autoPlay
        muted
        playsInline
      />
      {!streamStarted ? (
        <p style={{ marginTop: 10, color: '#666' }}>Avvio fotocamera…</p>
      ) : (
        <p style={{ marginTop: 10, color: '#666' }}>
          Inquadra il codice a barre o il QR del biglietto
        </p>
      )}
    </div>
  );
}

export default TicketScanner;
