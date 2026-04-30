/* global BarcodeDetector */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType, NotFoundException } from '@zxing/library';

const ZXING_HINTS = new Map([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128, BarcodeFormat.QR_CODE]],
  [DecodeHintType.TRY_HARDER, true],
]);

const CAM_CONSTRAINTS = {
  video: {
    facingMode: { ideal: 'environment' },
    width: { ideal: 1280 },
    height: { ideal: 720 },
  },
};

const TicketScanner = ({ onScanSuccess, onError, onCancel }) => {
  const videoRef = useRef(null);
  const zxingControlsRef = useRef(null);
  const rafRef = useRef(null);
  const activeRef = useRef(true);
  const [scanError, setScanError] = useState('');

  const stopAll = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try { zxingControlsRef.current?.stop(); } catch {}
    videoRef.current?.srcObject?.getTracks?.().forEach(t => t.stop());
  }, []);

  useEffect(() => {
    activeRef.current = true;

    const startNative = (detector) => {
      const loop = async () => {
        if (!activeRef.current) return;
        const v = videoRef.current;
        if (v && v.readyState === v.HAVE_ENOUGH_DATA) {
          try {
            const results = await detector.detect(v);
            if (results.length > 0) {
              stopAll();
              onScanSuccess(results[0].rawValue.trim());
              return;
            }
          } catch {}
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    };

    const startZxing = async (stream) => {
      const reader = new BrowserMultiFormatReader(ZXING_HINTS);
      const controls = await reader.decodeFromStream(
        stream,
        videoRef.current,
        (result, err) => {
          if (!activeRef.current) return;
          if (result) {
            stopAll();
            onScanSuccess(result.getText().trim());
          } else if (err && !(err instanceof NotFoundException)) {
            // non-fatal: frame illeggibile, ZXing riprova al prossimo
            console.warn('ZXing warn:', err.message);
          }
        }
      );
      zxingControlsRef.current = controls;
      // Autofocus continuo — ignorato silenziosamente se non supportato dal browser
      try {
        controls.streamVideoConstraintsApply?.(
          { advanced: [{ focusMode: 'continuous' }] }
        );
      } catch {}
    };

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(CAM_CONSTRAINTS);
        if (!activeRef.current) { stream.getTracks().forEach(t => t.stop()); return; }

        // Percorso preferenziale: BarcodeDetector nativo (Chrome/Android, Safari recente)
        if ('BarcodeDetector' in window) {
          try {
            const supported = await BarcodeDetector.getSupportedFormats();
            const formats = ['code_128', 'qr_code'].filter(f => supported.includes(f));
            if (formats.length > 0) {
              videoRef.current.srcObject = stream;
              startNative(new BarcodeDetector({ formats }));
              return;
            }
          } catch {}
        }

        // Fallback: ZXing (gestisce internamente il collegamento stream→video)
        await startZxing(stream);
      } catch (err) {
        if (!activeRef.current) return;
        setScanError(
          err.name === 'NotAllowedError'
            ? 'Permesso fotocamera negato.'
            : 'Impossibile avviare fotocamera.'
        );
        onError(err);
      }
    };

    init();
    return stopAll;
  }, [onScanSuccess, onError, stopAll]);

  return (
    <div className="d-flex flex-column align-items-center">
      <div style={{ position: 'relative', width: '100%' }}>
        <video
          ref={videoRef}
          className="w-100 rounded"
          style={{ height: '280px', objectFit: 'cover', backgroundColor: '#000', display: 'block' }}
          autoPlay
          muted
          playsInline
        />
        {/* Fasce scure sopra/sotto per isolare visivamente la zona di scansione */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(rgba(0,0,0,0.45) 0%, transparent 28%, transparent 72%, rgba(0,0,0,0.45) 100%)',
        }} />
        {/* Cornice di mira */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '82%', height: '40%',
          border: '2px solid rgba(255,255,255,0.85)',
          borderRadius: '6px',
          pointerEvents: 'none',
        }} />
      </div>
      <p className="text-muted small text-center mt-2 mb-2">
        Inquadra il codice a barre o il QR nella cornice
      </p>
      <button className="btn btn-secondary" onClick={() => { stopAll(); onCancel(); }}>
        Annulla
      </button>
      {scanError && <div className="text-danger small mt-2">{scanError}</div>}
    </div>
  );
};

export default TicketScanner;
