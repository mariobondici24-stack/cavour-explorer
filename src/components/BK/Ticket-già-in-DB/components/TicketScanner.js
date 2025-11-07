// src/components/TicketScanner.js
import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { NotFoundException } from '@zxing/library';

const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [lastCode, setLastCode] = useState('');
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    // Creiamo istanza e memorizziamo
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;

    // Usa metodo statico per elencare videocamere
    BrowserMultiFormatReader.listVideoInputDevices()
      .then((videoInputDevices) => {
        if (videoInputDevices.length === 0) {
          throw new Error('Nessuna videocamera disponibile');
        }
        // Scegli camera posteriore o prima disponibile
        const backCamera = videoInputDevices.find((device) =>
          device.label.toLowerCase().includes('back') ||
          device.label.toLowerCase().includes('rear')
        );
        const deviceId = backCamera ? backCamera.deviceId : videoInputDevices[0].deviceId;

        // Avvia il decoding
        codeReader.decodeFromVideoDevice(
          deviceId,
          videoRef.current,
          (result, err) => {
            if (result) {
              const text = result.getText();
              setLastCode(text);
              onScanSuccess(text);
              // Ferma streaming
              codeReader.reset();
            } else if (err && !(err instanceof NotFoundException)) {
              setScanError('Errore durante la lettura del codice.');
              onError(err);
            }
          }
        );
      })
      .catch((err) => {
        console.error('Errore inizializzazione scanner:', err);
        setScanError('Impossibile inizializzare la videocamera.');
        onError(err);
      });

    return () => {
      if (codeReaderRef.current) {
        codeReaderRef.current.reset();
      }
    };
  }, [onScanSuccess, onError]);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '400px', margin: '0 auto' }}>
      <video
        ref={videoRef}
        style={{ width: '100%', height: 'auto', borderRadius: '8px', backgroundColor: '#000' }}
        autoPlay
        muted
        playsInline
      />
      <button
        onClick={() => {
          if (codeReaderRef.current) codeReaderRef.current.reset();
          onCancel();
        }}
        style={{ marginTop: '10px', padding: '10px 20px', fontSize: '16px', cursor: 'pointer', backgroundColor: '#888', color: '#fff', border: 'none', borderRadius: '4px' }}
      >
        Annulla
      </button>
      {scanError && <p style={{ marginTop: '10px', color: 'red' }}>{scanError}</p>}
      {lastCode && <p style={{ marginTop: '10px', color: '#0a0' }}>Codice rilevato: {lastCode}</p>}
    </div>
  );
};

export default TicketScanner;
