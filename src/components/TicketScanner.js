import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { NotFoundException } from '@zxing/library';

/**
 * TicketScanner con feed della fotocamera ridotto per mostrare il pulsante Annulla
 */
const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    let active = true;
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;

    const stopCamera = () => {
      if (codeReaderRef.current) {
        try { codeReaderRef.current.reset(); } catch {};
      }
      const stream = videoRef.current?.srcObject;
      if (stream?.getTracks) {
        stream.getTracks().forEach(track => track.stop());
      }
    };

    BrowserMultiFormatReader.listVideoInputDevices()
      .then(devices => {
        if (!devices.length) throw new Error('Nessuna videocamera disponibile');
        const back = devices.find(d => /back|rear|environment/i.test(d.label));
        const constraints = {
          video: {
            ...(back ? { deviceId: { exact: back.deviceId } } : {}),
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
        codeReader.decodeFromConstraints(
          constraints,
          videoRef.current,
          (result, err) => {
            if (!active) return;
            if (result) {
              stopCamera();
              onScanSuccess(result.getText().trim());
            } else if (err && !(err instanceof NotFoundException)) {
              setScanError('Errore scanner: ' + err.message);
              stopCamera();
              onError(err);
            }
          }
        );
      })
      .catch(err => {
        setScanError(
          err.name === 'NotAllowedError'
            ? 'Permesso fotocamera negato.'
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
      try { codeReaderRef.current.reset(); } catch {};
    }
    const stream = videoRef.current?.srcObject;
    if (stream?.getTracks) {
      stream.getTracks().forEach(track => track.stop());
    }
    onCancel();
  };

  return (
    <div className="d-flex flex-column align-items-center">
      <video
        ref={videoRef}
        className="w-100 rounded mb-2"
        style={{ height: '200px', objectFit: 'cover', backgroundColor: '#000' }}
        autoPlay
        muted
        playsInline
      />
      <button className="btn btn-secondary mb-2" onClick={handleCancel}>
        Annulla
      </button>
      {scanError && <div className="text-danger small">{scanError}</div>}
    </div>
  );
};

export default TicketScanner;
