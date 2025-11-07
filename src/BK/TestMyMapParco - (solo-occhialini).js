import React, { useRef, useEffect, useState } from 'react';

const CameraOverlay = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const overlayImageSrc = "/occhialini.png";

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => console.error("Errore nell'accesso alla fotocamera", err));
  }, []);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = overlayImageSrc;
    img.onload = () => {
      overlayRef.current = img;
    };
  }, []);

  useEffect(() => {
    const drawOverlay = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || !overlayRef.current) return;
      
      const context = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (overlayRef.current) {
        const imgWidth = canvas.width * 0.6;
        const imgHeight = imgWidth * (overlayRef.current.height / overlayRef.current.width);
        const xPos = (canvas.width - imgWidth) / 2;
        const yPos = canvas.height * 0.3;
        context.drawImage(overlayRef.current, xPos, yPos, imgWidth, imgHeight);
      }
      requestAnimationFrame(drawOverlay);
    };
    drawOverlay();
  }, []);

  const takePhoto = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      setPhoto(canvas.toDataURL('image/png'));
    }
  };

  return (
    <div className="camera-container">
      {!photo ? (
        <>
          <canvas ref={canvasRef} className="overlay-canvas" />
          <video ref={videoRef} autoPlay playsInline style={{ display: 'none' }} />
          <button onClick={takePhoto} className="capture-button">Scatta la foto</button>
        </>
      ) : (
        <>
          <img src={photo} alt="Foto con occhialini di Cavour" className="captured-photo" />
          <button onClick={() => setPhoto(null)} className="retake-button">Scatta un'altra foto</button>
        </>
      )}
    </div>
  );
};

export default CameraOverlay;
