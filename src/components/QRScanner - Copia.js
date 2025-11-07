import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

/* global BarcodeDetector */

const QRScanner = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const absenceTimerRef = useRef(null);

  // Stati principali
  const [showVideo, setShowVideo] = useState(false);
  const [videoSrc, setVideoSrc] = useState('');
  const [showScannerUI, setShowScannerUI] = useState(true);
  const [showPageContent, setShowPageContent] = useState(false);

  // Stati per la pagina caricata (via fetch)
  const [pageUrl, setPageUrl] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [pageContent, setPageContent] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');

  // Stato che indica se la fotocamera è pronta
  const [isCameraReady, setIsCameraReady] = useState(false);

  // Stato per la linea rossa animata
  const [scanLinePosition, setScanLinePosition] = useState(0);
  const scanDirection = useRef(1);

  // Forza reload se la pagina viene ripristinata dalla cache (bfcache)
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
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

        // ESEMPIO di gestione (adatta al tuo scenario):
        if (scannedData.includes('video=')) {
          // Caso in cui il QR code rimanda a un video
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
          // Caso in cui il QR code rimanda a una pagina del tuo sito
          try {
            const urlObj = new URL(scannedData);
            const slug = urlObj.pathname.replace(/^\/|\/$/g, '');
            if (slug) {
              const apiUrl = `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&_embed`;
              setPageUrl(apiUrl);
              setShowPageContent(true);
              setShowScannerUI(false);
              setShowVideo(false);
            }
          } catch (err) {
            console.error("Errore nell'analisi dell'URL:", err);
          }
        } else if (scannedData.startsWith('http')) {
          // Caso in cui il QR code punta a un URL generico
          window.location.href = scannedData;
        }
      } else {
        // Se non ci sono barcodes, dopo un piccolo ritardo, reimposta la UI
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
      // Fallback con jsQR se BarcodeDetector non è supportato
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

          // Quando i metadati sono caricati, la fotocamera è pronta
          videoRef.current.onloadedmetadata = () => {
            setIsCameraReady(true);
            if ('BarcodeDetector' in window) {
              const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
              const detectBarcodes = () => {
                if (videoRef.current) {
                  barcodeDetector
                    .detect(videoRef.current)
                    .then((barcodes) => {
                      processBarcodes(barcodes);
                    })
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

    // Animazione della linea rossa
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
      if (absenceTimerRef.current) {
        clearTimeout(absenceTimerRef.current);
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  // Fetch dei dati dalla REST API di WordPress
  useEffect(() => {
    if (pageUrl) {
      fetch(pageUrl)
        .then((response) => response.json())
        .then((data) => {
          if (data.length > 0) {
            const pageData = data[0];
            setPageTitle(pageData.title.rendered);
            setPageContent(pageData.content.rendered);
            if (
              pageData._embedded &&
              pageData._embedded['wp:featuredmedia'] &&
              pageData._embedded['wp:featuredmedia'][0]
            ) {
              setFeaturedImage(pageData._embedded['wp:featuredmedia'][0].source_url);
            }
          } else {
            console.error('Nessuna pagina trovata per lo slug specificato.');
          }
        })
        .catch((error) => {
          console.error('Errore nel recupero dei contenuti della pagina:', error);
        });
    }
  }, [pageUrl]);

  // Determina se il contenitore deve catturare gli eventi pointer
  const containerPointerEvents = showScannerUI || showVideo || showPageContent ? 'auto' : 'none';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100vh - 120px)', // Adatta se header/footer hanno dimensioni diverse
        overflow: 'hidden',
        backgroundColor: '#fff',
        boxSizing: 'border-box',
        pointerEvents: containerPointerEvents,
      }}
    >
      {/* Se NON stai visualizzando la pagina WP, mostra la fotocamera e la UI */}
      {!showPageContent && (
        <>
          {/* Video della fotocamera */}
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

          {/* Overlay dello scanner, ma solo se la fotocamera è pronta */}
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

          {/* Se abbiamo un video da mostrare (es. dopo scansione) */}
          {showVideo && (
            <video
              src={videoSrc}
              width="100%"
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
                pointerEvents: 'none',
              }}
            ></video>
          )}
        </>
      )}

      {/* Se dobbiamo mostrare la pagina caricata dal QR */}
      {showPageContent && (
        <div
          style={{
            position: 'absolute',
            top: '0px', // Se vuoi più spazio, aumenta
            bottom: '60px', // lascia spazio al footer
            left: 0,
            right: 0,
            overflowY: 'auto',
            backgroundColor: '#fff',
            padding: '20px',
            boxSizing: 'border-box',
            zIndex: 1000,
          }}
        >
          <h1 style={{ marginBottom: '20px' }}>{pageTitle}</h1>
          {featuredImage && (
            <img
              src={featuredImage}
              alt="Immagine in evidenza"
              style={{ width: '100%', marginBottom: '20px' }}
            />
          )}
          <div dangerouslySetInnerHTML={{ __html: pageContent }} />
        </div>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
    </div>
  );
};

export default QRScanner;
