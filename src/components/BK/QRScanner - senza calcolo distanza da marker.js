import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

/* global BarcodeDetector */

const QRScanner = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [error, setError] = useState(null);
  const [showVideo, setShowVideo] = useState(false);
  const [videoSrc, setVideoSrc] = useState('');
  const detectionTimeout = useRef(null);
  
  useEffect(() => {
    const startScanner = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', true);
          videoRef.current.play();
        }

        if ('BarcodeDetector' in window) {
          const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
          const detectBarcodes = () => {
            if (videoRef.current) {
              barcodeDetector
                .detect(videoRef.current)
                .then((barcodes) => {
                  if (barcodes.length > 0) {
                    const scannedData = barcodes[0].rawValue;
                    console.log("QR Code Scanned:", scannedData);
                    
                    if (scannedData.includes('video=')) {
                      const videoUrl = new URL(scannedData);
                      const videoParam = videoUrl.searchParams.get('video');
                      if (videoParam) {
                        setVideoSrc(`https://francescor65.sg-host.com/wp-content/uploads/2025/02/${videoParam}`);
                        setShowVideo(true);
                      }
                    } else if (scannedData.startsWith('http')) {
                      // Se il QR code è un URL, apri la landing page
                      window.location.href = scannedData;
                    }
                    
                    // Resetta il timer ogni volta che il QR viene rilevato
                    if (detectionTimeout.current) {
                      clearTimeout(detectionTimeout.current);
                    }
                    detectionTimeout.current = setTimeout(() => {
                      setShowVideo(false);
                      setVideoSrc('');
                    }, 500); // Ridotto il tempo a 500ms per reattività immediata
                  } else {
                    // Se il QR non è rilevato, inizia il conto alla rovescia per nascondere il video
                    if (!detectionTimeout.current) {
                      detectionTimeout.current = setTimeout(() => {
                        setShowVideo(false);
                        setVideoSrc('');
                      }, 500); // Nasconde il video rapidamente quando il QR non è più rilevato
                    }
                  }
                  requestAnimationFrame(detectBarcodes);
                })
                .catch((err) => {
                  console.error('Errore nella rilevazione del QR code:', err);
                  requestAnimationFrame(detectBarcodes);
                });
            }
          };
          detectBarcodes();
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
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <video
        ref={videoRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
        muted
        autoPlay
        playsInline
      ></video>

      {showVideo && (
        <video
          src={videoSrc}
          width="100%"
          height="auto"
          autoPlay
          loop
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
            background: 'transparent',
            pointerEvents: 'none',
          }}
        ></video>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
    </div>
  );
};

export default QRScanner;
