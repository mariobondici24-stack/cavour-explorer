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
  const [videoSize, setVideoSize] = useState(100);
  const [showScannerUI, setShowScannerUI] = useState(true);
  const [scanLinePosition, setScanLinePosition] = useState(0);
  const scanDirection = useRef(1);

  useEffect(() => {
    const startScanner = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', true);
          videoRef.current.muted = true;
          videoRef.current.play();
        }

        if ('BarcodeDetector' in window) {
          const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
          const detectBarcodes = () => {
            if (videoRef.current) {
              barcodeDetector.detect(videoRef.current)
                .then((barcodes) => processBarcodes(barcodes))
                .catch((err) => console.error('Errore nella rilevazione del QR code:', err));
            }
            requestAnimationFrame(detectBarcodes);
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

    const processBarcodes = (barcodes) => {
      if (barcodes.length > 0) {
        setShowScannerUI(true);

        const scannedData = barcodes[0].rawValue;
        console.log("QR Code Scanned:", scannedData);

        if (scannedData.includes('video=')) {
          const videoUrl = new URL(scannedData);
          const videoParam = videoUrl.searchParams.get('video');
          if (videoParam) {
            setVideoSrc(`https://francescor65.sg-host.com/wp-content/uploads/2025/02/${videoParam}`);
            setShowVideo(true);
            setShowScannerUI(false);
          }
        } else if (scannedData.startsWith('http')) {
          window.location.href = scannedData;
          return;
        }
      } else {
        setShowVideo(false);
        setShowScannerUI(true);
      }
    };

    const animateScanLine = () => {
      setScanLinePosition((prev) => {
        let newPos = prev + scanDirection.current * 2;
        if (newPos >= 90 || newPos <= 0) {
          scanDirection.current *= -1;
        }
        return newPos;
      });
    };

    const scanAnimation = setInterval(animateScanLine, 30);
    startScanner();

    return () => {
      clearInterval(scanAnimation);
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

      {showScannerUI && (
        <>
          <div style={{
            position: 'absolute',
            top: '5%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px',
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            color: 'white',
            borderRadius: '10px',
            textAlign: 'center',
            zIndex: 1000,
          }}>
            Inquadra un QR Code per avviare la scansione
          </div>
          <div style={{
            position: 'absolute',
            top: '10%',
            left: '10%',
            width: '80%',
            height: '60%',
            border: '2px solid rgba(255, 255, 255, 0.5)',
            backgroundSize: '20px 20px',
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
            pointerEvents: 'none',
          }}></div>
          <div style={{
            position: 'absolute',
            top: `${scanLinePosition}%`,
            left: '10%',
            width: '80%',
            height: '3px',
            background: 'red',
            boxShadow: '0 0 10px red',
            transition: 'top 0.05s linear',
          }}></div>
        </>
      )}

      {showVideo && (
        <video
          src={videoSrc}
          width={`${videoSize}%`}
          height="auto"
          autoPlay
          loop
          playsInline
          muted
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
