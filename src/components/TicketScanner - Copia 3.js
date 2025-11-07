// src/components/TicketScanner.js
import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { NotFoundException } from '@zxing/library';

/**
 * TicketScanner con validazione numerica a 22 cifre
 */
const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;
    let active = true;
    let deviceConstraints;

    // funzione di stop
    const stopCamera = () => {
      if (codeReaderRef.current) {
        try { codeReaderRef.current.reset(); } catch {}
      }
      const stream = videoRef.current?.srcObject;
      if (stream?.getTracks) {
        stream.getTracks().forEach(track => track.stop());
      }
    };

    // inizializza scanner
    BrowserMultiFormatReader.listVideoInputDevices()
      .then(devices => {
        if (!devices || devices.length === 0) {
          throw new Error('Nessuna videocamera disponibile');
        }
        const back = devices.find(d => /back|rear|environment/i.test(d.label));
        const deviceId = back ? back.deviceId : devices[0].deviceId;
        // constraints con autofocus su environment
        deviceConstraints = {
          video: {
            deviceId: { exact: deviceId },
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
        // scansione continua
        codeReader.decodeFromConstraints(
          deviceConstraints,
          videoRef.current,
          (result, err) => {
            if (!active) return;
            if (result) {
              const text = result.getText().trim();
              // validazione: solo numeri e 22 cifre
              if (/^\d{22}$/.test(text)) {
                stopCamera();
                onScanSuccess(text);
              } else {
                console.warn('Lettura errata, non è un codice valido:', text);
                setScanError('Codice non valido, deve contenere esattamente 22 cifre numeriche.');
                // continua a scansionare senza stop
              }
            } else if (err && !(err instanceof NotFoundException)) {
              console.error('Errore scanner:', err);
              setScanError('Errore durante la scansione: ' + err.message);
              stopCamera();
              onError(err);
            }
          }
        );
      })
      .catch(err => {
        console.error('Init scanner error:', err);
        setScanError(
          err.name === 'NotAllowedError'
            ? 'Permesso fotocamera negato. Abilitalo nelle impostazioni.'
            : 'Impossibile avviare fotocamera.'
        );
        onError(err);
      });

    return () => {
      active = false;
      stopCamera();
    };
  }, [onScanSuccess, onError]);

  const handleCancel = () => {
    if (codeReaderRef.current) {
      try { codeReaderRef.current.reset(); } catch {}
    }
    const stream = videoRef.current?.srcObject;
    if (stream?.getTracks) stream.getTracks().forEach(track => track.stop());
    onCancel();
  };

  return (
    <div style={containerStyle}>
      <video
        ref={videoRef}
        style={videoStyle}
        autoPlay
        muted
        playsInline
      />
      <button onClick={handleCancel} style={buttonStyle}>Annulla</button>
      {scanError && <p style={errorStyle}>{scanError}</p>}
    </div>
  );
};

const containerStyle = {
  position: 'relative',
  textAlign: 'center',
  backgroundColor: '#fff',
  padding: 16,
  borderRadius: 8,
  maxWidth: 400,
  margin: 'auto'
};
const videoStyle = {
  width: '100%',
  borderRadius: 8,
  backgroundColor: '#000'
};
const buttonStyle = {
  marginTop: 12,
  padding: '8px 16px',
  backgroundColor: '#888',
  color: '#fff',
  border: 'none',
  borderRadius: 4,
  cursor: 'pointer'
};
const errorStyle = {
  marginTop: 10,
  color: 'red',
  fontSize: 12
};

export default TicketScanner;
