import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

/* global BarcodeDetector */ // Indica a ESLint che BarcodeDetector è una variabile globale

const QRScanner = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const startScanner = async () => {
      try {
        // Accesso alla fotocamera
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', true); // Necessario per iOS
          videoRef.current.play();
        }

        // Verifica supporto BarcodeDetector
        if ('BarcodeDetector' in window) {
          const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
          const detectBarcodes = () => {
            if (videoRef.current) {
              barcodeDetector
                .detect(videoRef.current)
                .then((barcodes) => {
                  if (barcodes.length > 0) {
                    setQrCodeData(barcodes[0].rawValue);
                  } else {
                    requestAnimationFrame(detectBarcodes);
                  }
                })
                .catch((err) => {
                  console.error('Errore nella rilevazione del QR code:', err);
                  requestAnimationFrame(detectBarcodes);
                });
            }
          };
          detectBarcodes(); // Avvia la scansione
        } else {
          console.error('API BarcodeDetector non supportata nel browser corrente.');
          setError('La scansione dei QR code non è supportata su questo dispositivo.');
        }
      } catch (err) {
        setError('Impossibile accedere alla fotocamera. Verifica i permessi.');
        console.error("Errore nell'accesso alla fotocamera:", err);
      }
    };

    startScanner();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div>
      <h2>Scanner QR Code</h2>
      {qrCodeData ? (
        <div>
          <p>QR Code rilevato:</p>
          <p><strong>{qrCodeData}</strong></p>
          <button onClick={() => (window.location.href = qrCodeData)}>Apri Link</button>
        </div>
      ) : (
        <div>
          <p>Inquadra un QR Code con la fotocamera.</p>
          {error && <p style={{ color: 'red' }}>{error}</p>}
        </div>
      )}
      <video ref={videoRef} style={{ width: '100%', height: 'auto' }} muted autoPlay playsInline></video>
      <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
    </div>
  );
};

export default QRScanner;
