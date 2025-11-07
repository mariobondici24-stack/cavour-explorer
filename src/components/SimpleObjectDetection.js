import React, { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

const InteractiveObjectDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [model, setModel] = useState(null);
  const [detections, setDetections] = useState([]);
  const [selectedDetection, setSelectedDetection] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingModel, setLoadingModel] = useState(true);

  // Carica il modello COCO-SSD all'avvio
  useEffect(() => {
    cocoSsd.load()
      .then((loadedModel) => {
        setModel(loadedModel);
        setLoadingModel(false);
        console.log('COCO-SSD model loaded.');
      })
      .catch((err) => {
        console.error('Error loading model:', err);
        setErrorMsg('Errore nel caricamento del modello.');
        setLoadingModel(false);
      });
  }, []);

  // Ottieni il live feed dalla fotocamera
  useEffect(() => {
    const getCameraStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (error) {
        console.error('Camera error:', error);
        setErrorMsg('Errore nell\'accesso alla fotocamera.');
      }
    };
    getCameraStream();
  }, []);

  // Esegui l'inferenza ogni 500ms
  useEffect(() => {
    let detectInterval;
    if (model && videoRef.current) {
      detectInterval = setInterval(() => {
        runDetection();
      }, 500);
    }
    return () => {
      if (detectInterval) clearInterval(detectInterval);
    };
  }, [model]);

  // Esegui il modello sul frame corrente del video e disegna i bounding box
  const runDetection = async () => {
    if (!model || !videoRef.current || videoRef.current.readyState !== 4) return;
    try {
      const predictions = await model.detect(videoRef.current);
      setDetections(predictions);
      drawPredictions(predictions);
    } catch (err) {
      console.error(err);
    }
  };

  // Disegna il frame video e i bounding box sul canvas (per riferimento)
  const drawPredictions = (predictions) => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      ctx.font = '16px Arial';
      ctx.textBaseline = 'top';
      predictions.forEach(pred => {
        const [x, y, width, height] = pred.bbox;
        ctx.strokeStyle = '#00FFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
        const text = `${pred.class} (${(pred.score * 100).toFixed(1)}%)`;
        ctx.fillStyle = '#00FFFF';
        const textWidth = ctx.measureText(text).width;
        ctx.fillRect(x, y, textWidth + 8, 20);
        ctx.fillStyle = '#000000';
        ctx.fillText(text, x + 4, y + 2);
      });
    }
  };

  // Calcola i fattori di scala per allineare gli overlay HTML
  const getScalingFactors = () => {
    if (!canvasRef.current) return { scaleX: 1, scaleY: 1 };
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = rect.width / canvasRef.current.width;
    const scaleY = rect.height / canvasRef.current.height;
    return { scaleX, scaleY };
  };

  return (
    <div style={{ position: 'relative' }}>
      {loadingModel && <div>Caricamento modello...</div>}
      {errorMsg && <div style={{ color: 'red' }}>{errorMsg}</div>}
      {/* Video nascosto; il feed viene disegnato sul canvas */}
      <video
        ref={videoRef}
        style={{ display: 'none' }}
        playsInline
        muted
      />
      {/* Canvas per mostrare il live feed e i bounding box */}
      <canvas
        ref={canvasRef}
        style={{ width: '100%', maxHeight: '80vh', background: '#eee' }}
      />
      {/* Overlay HTML per rendere interattivi i bounding box */}
      {detections.map((pred, index) => {
        const [x, y, width, height] = pred.bbox;
        const { scaleX, scaleY } = getScalingFactors();
        return (
          <div
            key={index}
            onClick={() => setSelectedDetection(pred)}
            style={{
              position: 'absolute',
              left: x * scaleX,
              top: y * scaleY,
              width: width * scaleX,
              height: height * scaleY,
              border: '2px solid red',
              cursor: 'pointer',
              backgroundColor: 'rgba(255, 0, 0, 0.2)'
            }}
          >
            <span style={{
              backgroundColor: 'red',
              color: 'white',
              fontSize: '12px',
              padding: '2px'
            }}>
              {pred.class} {(pred.score * 100).toFixed(1)}%
            </span>
          </div>
        );
      })}
      {/* Modal interattivo per visualizzare i dettagli */}
      {selectedDetection && (
        <div style={{
          position: 'fixed',
          top: '30%',
          left: '30%',
          width: '40%',
          padding: '20px',
          backgroundColor: 'white',
          border: '1px solid black',
          zIndex: 1000
        }}>
          <h2>{selectedDetection.class}</h2>
          <p>Confidenza: {(selectedDetection.score * 100).toFixed(1)}%</p>
          <p>Bounding Box: {selectedDetection.bbox.map(n => n.toFixed(1)).join(', ')}</p>
          <button onClick={() => setSelectedDetection(null)}>Chiudi</button>
        </div>
      )}
    </div>
  );
};

export default InteractiveObjectDetection;
