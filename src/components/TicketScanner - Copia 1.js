// src/components/TicketScanner.js
import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';

const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;

    // Recupera videocamere e seleziona la back (environment)
    BrowserMultiFormatReader.listVideoInputDevices()
      .then((devices) => {
        if (!devices || devices.length === 0) {
          throw new Error('Nessuna videocamera trovata');
        }
        const backCamera = devices.find(d => /back|rear/i.test(d.label));
        const deviceId = backCamera
          ? backCamera.deviceId
          : devices[0].deviceId;

        const constraints = {
          video: {
            deviceId: { exact: deviceId },
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };

        // Scansione singola con autofocus e risoluzione ideali
        return codeReader.decodeOnceFromConstraints(
          constraints,
          videoRef.current
        );
      })
      .then(result => {
        const text = result.getText();
        console.log('Scanner risultato:', text);
        stopCamera();
        onScanSuccess(text);
      })
      .catch(err => {
        console.error('Errore scanner:', err);
        setScanError(err.message || 'Errore durante la scansione');
        stopCamera();
        onError(err);
      });

    // pulizia al dismount
    return () => stopCamera();

    function stopCamera() {
      if (codeReaderRef.current) {
        try { codeReaderRef.current.reset(); } catch {};
      }
      const stream = videoRef.current && videoRef.current.srcObject;
      if (stream && stream.getTracks) {
        stream.getTracks().forEach(t => t.stop());
      }
    }
  }, [onScanSuccess, onError]);

  const handleCancel = () => {
    console.log('Scanner annullato');
    if (codeReaderRef.current) {
      try { codeReaderRef.current.reset(); } catch {};
    }
    const stream = videoRef.current && videoRef.current.srcObject;
    if (stream && stream.getTracks) {
      stream.getTracks().forEach(t => t.stop());
    }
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

      <div style={{ marginTop: 12 }}>
        <button onClick={handleCancel} style={buttonStyle}>
          Annulla
        </button>
      </div>

      {scanError && <p style={errorStyle}>{scanError}</p>}
    </div>
  );
};

const containerStyle = {
  textAlign: 'center',
  padding: 20,
  border: '1px solid #ccc',
  borderRadius: 8,
  backgroundColor: '#fff'
};

const videoStyle = {
  width: '100%',
  maxWidth: 400,
  height: 'auto',
  borderRadius: 8,
  backgroundColor: '#000'
};

const buttonStyle = {
  padding: '10px 20px',
  fontSize: 16,
  cursor: 'pointer',
  backgroundColor: '#888',
  color: '#fff',
  border: 'none',
  borderRadius: 4
};

const errorStyle = {
  marginTop: 10,
  color: 'red'
};

export default TicketScanner;
