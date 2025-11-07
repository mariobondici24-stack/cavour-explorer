// src/components/TicketScanner.js
import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { NotFoundException } from '@zxing/library';

/**
 * TicketScanner con retry automatico e gestione permessi
 */
const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;
    let active = true;
    let constraints = null;

    // Ferma reader e videocamera
    function stopCamera() {
      if (codeReaderRef.current) {
        try { codeReaderRef.current.reset(); } catch {}
      }
      const stream = videoRef.current?.srcObject;
      if (stream?.getTracks) {
        stream.getTracks().forEach(track => track.stop());
      }
    }

    // Inizio scansione one-shot con retry
    BrowserMultiFormatReader.listVideoInputDevices()
      .then(devices => {
        if (!devices || devices.length === 0) {
          throw new Error('Nessuna videocamera disponibile');
        }
        const back = devices.find(d => /back|rear|environment/i.test(d.label));
        const deviceId = back ? back.deviceId : devices[0].deviceId;
        constraints = {
          video: {
            deviceId: { exact: deviceId },
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
        return codeReader.decodeOnceFromConstraints(constraints, videoRef.current);
      })
      .then(result => {
        if (!active) return;
        const text = result.getText().trim();
        stopCamera();
        onScanSuccess(text);
      })
      .catch(err => {
        if (!active) return;
        // Permessi negati
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setScanError('Permesso fotocamera negato: abilitalo dalle impostazioni del browser.');
          return;
        }
        // QR non trovato o timeout: retry dopo 1s
        if (err instanceof NotFoundException || err.name === 'TimeoutError') {
          console.warn('QR non trovato, ritento...');
          setTimeout(() => {
            if (!active || !constraints) return;
            try { codeReader.reset(); } catch {};
            codeReader.decodeOnceFromConstraints(constraints, videoRef.current)
              .then(r => {
                if (!active) return;
                const txt = r.getText().trim();
                stopCamera();
                onScanSuccess(txt);
              })
              .catch(e => {
                // eventuale retry ricorsivo
                console.warn('Secondo tentativo fallito, riprovo...', e);
              });
          }, 1000);
          return;
        }
        // Errore grave
        console.error('Errore scanner:', err);
        setScanError(err.message || 'Errore durante la scansione');
        stopCamera();
        onError(err);
      });

    // Cleanup
    return () => {
      active = false;
      stopCamera();
    };
  }, [onScanSuccess, onError]);

  const handleCancel = () => {
    // Annulla
    if (codeReaderRef.current) {
      try { codeReaderRef.current.reset(); } catch {}
    }
    const stream = videoRef.current?.srcObject;
    if (stream?.getTracks) stream.getTracks().forEach(t => t.stop());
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
      <div style={overlayStyle}>Inquadra il codice a 10–15 cm</div>
      <button onClick={handleCancel} style={buttonStyle}>Annulla</button>
      {scanError && <p style={errorStyle}>{scanError}</p>}
    </div>
  );
};

// Stili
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
const overlayStyle = {
  position: 'absolute',
  top: 8,
  left: '50%',
  transform: 'translateX(-50%)',
  padding: '4px 8px',
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  color: '#fff',
  borderRadius: 4,
  fontSize: 12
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
