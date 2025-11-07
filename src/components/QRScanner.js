import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

/* global BarcodeDetector */

const QRScanner = (props) => {
  // Callback dalla props
  const { onQRCodeScanned } = props;

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const absenceTimerRef = useRef(null);

  // Stati principali
  const [showVideo, setShowVideo] = useState(false);
  const [videoSrc, setVideoSrc] = useState('');
  const [showScannerUI, setShowScannerUI] = useState(true);
  const [showPageContent, setShowPageContent] = useState(false);

  // Stati per il contenuto della pagina (via fetch)
  const [pageUrl, setPageUrl] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [pageContent, setPageContent] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');

  // Stato per indicare se la fotocamera è pronta
  const [isCameraReady, setIsCameraReady] = useState(false);

  // Stato per la linea rossa animata
  const [scanLinePosition, setScanLinePosition] = useState(0);
  const scanDirection = useRef(1);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    let animationFrameId;
    let scanAnimationInterval;

    const processBarcodes = (barcodes) => {
      if (barcodes.length > 0) {
        if (absenceTimerRef.current) {
          clearTimeout(absenceTimerRef.current);
          absenceTimerRef.current = null;
        }
        const scannedData = barcodes[0].rawValue;
        console.log('QR Code Scanned:', scannedData);

        if (scannedData.includes('video=')) {
          try {
            const videoUrl = new URL(scannedData);
            const videoParam = videoUrl.searchParams.get('video');
            if (videoParam) {
              setVideoSrc(
                `https://francescor65.sg-host.com/wp-content/uploads/2025/02/${videoParam}`
              );
              setShowVideo(true);
              setShowScannerUI(false);
              setShowPageContent(false);
            }
          } catch (err) {
            console.error("Errore nell'analisi dell'URL:", err);
          }
        } else if (
          scannedData.startsWith('http') &&
          scannedData.includes('francescor65.sg-host.com')
        ) {
          try {
            const urlObj = new URL(scannedData);
            // Estrae lo slug dalla URL (es. "nome-pagina")
            const slug = urlObj.pathname.replace(/^\/|\/$/g, '');
            if (slug) {
              // Chiamata al REST API di WordPress per recuperare il contenuto della pagina
              fetch(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&_embed`)
                .then(response => {
                  if (!response.ok) {
                    throw new Error('Errore nel caricamento della pagina');
                  }
                  return response.json();
                })
                .then(data => {
                  if (data && data.length > 0) {
                    const pageData = data[0];
                    setPageUrl(pageData.link);
                    setPageTitle(pageData.title.rendered);
                    setPageContent(pageData.content.rendered);
                    // Controlla se è presente l'immagine in evidenza
                    if (
                      pageData._embedded &&
                      pageData._embedded['wp:featuredmedia'] &&
                      pageData._embedded['wp:featuredmedia'].length > 0
                    ) {
                      setFeaturedImage(pageData._embedded['wp:featuredmedia'][0].source_url);
                    } else {
                      setFeaturedImage('');
                    }
                  }
                  setShowPageContent(true);
                  setShowScannerUI(false);
                  setShowVideo(false);
                })
                .catch(error => console.error(error));
              // Richiama la callback, se definita
              if (onQRCodeScanned) {
                onQRCodeScanned(slug);
              }
            }
          } catch (err) {
            console.error("Errore nell'analisi dell'URL:", err);
          }
        } else if (scannedData.startsWith('http')) {
          window.location.href = scannedData;
        }
      } else {
        if (!absenceTimerRef.current) {
          absenceTimerRef.current = setTimeout(() => {
            setShowVideo(false);
            setShowScannerUI(true);
            absenceTimerRef.current = null;
          }, 300);
        }
      }
    };

    const startFallbackScanning = () => {
      const tick = () => {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          if (video.videoWidth === 0 || video.videoHeight === 0) {
            animationFrameId = requestAnimationFrame(tick);
            return;
          }
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const context = canvas.getContext('2d');
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code) {
            processBarcodes([{ rawValue: code.data }]);
          } else {
            processBarcodes([]);
          }
        }
        animationFrameId = requestAnimationFrame(tick);
      };
      tick();
    };

    const startScanner = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', true);
          videoRef.current.muted = true;
          videoRef.current.play();

          videoRef.current.onloadedmetadata = () => {
            setIsCameraReady(true);
            if ('BarcodeDetector' in window) {
              const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
              const detectBarcodes = () => {
                if (videoRef.current) {
                  barcodeDetector
                    .detect(videoRef.current)
                    .then((barcodes) => processBarcodes(barcodes))
                    .catch((err) =>
                      console.error('Errore nella rilevazione del QR code:', err)
                    );
                }
                animationFrameId = requestAnimationFrame(detectBarcodes);
              };
              detectBarcodes();
            } else {
              startFallbackScanning();
            }
          };
        }
      } catch (err) {
        console.error("Errore nell'accesso alla fotocamera:", err);
      }
    };

    const animateScanLine = () => {
      setScanLinePosition((prev) => {
        let newPos = prev + scanDirection.current * 2;
        if (newPos >= 100) {
          newPos = 100;
          scanDirection.current = -1;
        } else if (newPos <= 0) {
          newPos = 0;
          scanDirection.current = 1;
        }
        return newPos;
      });
    };

    scanAnimationInterval = setInterval(animateScanLine, 30);
    startScanner();

    return () => {
      clearInterval(scanAnimationInterval);
      cancelAnimationFrame(animationFrameId);
      if (absenceTimerRef.current) clearTimeout(absenceTimerRef.current);
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100vh - 120px)',
        overflow: 'hidden',
        backgroundColor: '#fff',
        boxSizing: 'border-box',
      }}
    >
      {/* Visualizza il contenuto della pagina se attivo */}
      {showPageContent && (
        <div className="page-content" style={{ padding: '20px' }}>
          {featuredImage && (
            <div className="featured-image" style={{ marginBottom: '20px' }}>
              <img
                src={featuredImage}
                alt={pageTitle}
                style={{ maxWidth: '100%', height: 'auto' }}
              />
            </div>
          )}
          <h2>{pageTitle}</h2>
          <div dangerouslySetInnerHTML={{ __html: pageContent }} />
        </div>
      )}

      {/* Visualizza il video e l'interfaccia dello scanner se il contenuto della pagina non è attivo */}
      {!showPageContent && (
        <>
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

          {showScannerUI && isCameraReady && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: '80%',
                height: '60%',
                transform: 'translate(-50%, -50%)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
                backgroundSize: '20px 20px',
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  marginTop: '10px',
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '4px',
                  textAlign: 'center',
                }}
              >
                Inquadra un QR Code per avviare la scansione
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  width: '100%',
                  height: '3px',
                  background: 'red',
                  boxShadow: '0 0 10px red',
                  transition: 'top 0.05s linear',
                  top: `${scanLinePosition}%`,
                }}
              />
            </div>
          )}
        </>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
    </div>
  );
};

export default QRScanner;
