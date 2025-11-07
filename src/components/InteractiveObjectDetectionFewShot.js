import React, { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs';

const SIMILARITY_THRESHOLD = 0.85; // soglia per la similarità (cosine similarity)

const cosineSimilarity = (vecA, vecB) => {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const normA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const normB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (normA * normB);
};

const InteractiveObjectDetectionFewShot = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [cocoModel, setCocoModel] = useState(null);
  const [featureModel, setFeatureModel] = useState(null);
  const [detections, setDetections] = useState([]);
  const [selectedDetection, setSelectedDetection] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingModel, setLoadingModel] = useState(true);
  const [referenceEmbeddings, setReferenceEmbeddings] = useState([]);
  const [matchedDetections, setMatchedDetections] = useState({}); // mapping: detection index -> { label, similarity }

  // Carica i modelli COCO-SSD e MobileNet all'avvio
  useEffect(() => {
    const loadModels = async () => {
      try {
        const loadedCoco = await cocoSsd.load();
        setCocoModel(loadedCoco);
        console.log('COCO-SSD model loaded.');
      } catch (err) {
        console.error('Error loading COCO-SSD model:', err);
        setErrorMsg('Errore nel caricamento di COCO-SSD.');
      }
      try {
        const loadedMobileNet = await mobilenet.load();
        setFeatureModel(loadedMobileNet);
        console.log('MobileNet (feature extraction) loaded.');
      } catch (err) {
        console.error('Error loading MobileNet model:', err);
        setErrorMsg('Errore nel caricamento di MobileNet.');
      }
      setLoadingModel(false);
    };
    loadModels();
  }, []);

  // Carica il file degli embeddings di riferimento (assicurati che il file sia nella cartella public)
  useEffect(() => {
    const loadReferenceEmbeddings = async () => {
      try {
        const response = await fetch('/embeddings_dataset.json');
        const data = await response.json();
        // Ogni oggetto ha "id" e "embedding"
        setReferenceEmbeddings(data);
        console.log('Reference embeddings loaded:', data);
      } catch (err) {
        console.error('Error loading reference embeddings:', err);
      }
    };
    loadReferenceEmbeddings();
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
          await videoRef.current.play();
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
    if (cocoModel && videoRef.current) {
      detectInterval = setInterval(() => {
        runDetection();
      }, 500);
    }
    return () => {
      if (detectInterval) clearInterval(detectInterval);
    };
  }, [cocoModel, featureModel, referenceEmbeddings]);

  // Funzione per eseguire l'inferenza con COCO-SSD e confrontare gli embeddings
  const runDetection = async () => {
    if (!cocoModel || !videoRef.current || videoRef.current.readyState !== 4) return;
    try {
      // Ottieni le predizioni dal modello COCO-SSD
      const predictions = await cocoModel.detect(videoRef.current);
      setDetections(predictions);
      // Per ciascuna predizione, estrai l'embedding dalla regione del bounding box e confrontalo
      const currentMatches = {};
      for (let i = 0; i < predictions.length; i++) {
        const pred = predictions[i];
        const embedding = await extractEmbeddingFromBBox(pred.bbox);
        if (embedding && referenceEmbeddings.length > 0) {
          let bestMatch = null;
          let bestSimilarity = -1;
          referenceEmbeddings.forEach(ref => {
            const sim = cosineSimilarity(embedding, ref.embedding);
            if (sim > bestSimilarity) {
              bestSimilarity = sim;
              bestMatch = ref;
            }
          });
          if (bestSimilarity >= SIMILARITY_THRESHOLD) {
            // Utilizza ref.id come etichetta, dato che il file non contiene un campo "label"
            currentMatches[i] = { label: bestMatch.id, similarity: bestSimilarity };
          }
        }
      }
      setMatchedDetections(currentMatches);
      drawPredictions(predictions);
    } catch (err) {
      console.error(err);
    }
  };

  // Funzione per estrarre l'embedding dalla regione definita dal bounding box
  const extractEmbeddingFromBBox = async (bbox) => {
    if (!featureModel || !videoRef.current) return null;
    const [x, y, width, height] = bbox;
    const fullFrame = tf.browser.fromPixels(videoRef.current);
    const startY = Math.floor(y);
    const startX = Math.floor(x);
    const boxWidth = Math.floor(width);
    const boxHeight = Math.floor(height);
    const cropped = fullFrame.slice([startY, startX, 0], [boxHeight, boxWidth, 3]);
    const resized = tf.image.resizeBilinear(cropped, [224, 224]);
    const normalized = resized.toFloat().div(tf.scalar(127.5)).sub(tf.scalar(1));
    const batched = normalized.expandDims(0);
    const activation = featureModel.infer(batched, 'conv_preds');
    const embeddingArray = await activation.data();
    tf.dispose([fullFrame, cropped, resized, normalized, batched, activation]);
    return Array.from(embeddingArray);
  };

  // Disegna il live feed e le annotazioni sul canvas
  const drawPredictions = (predictions) => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      ctx.font = '16px Arial';
      ctx.textBaseline = 'top';
      predictions.forEach((pred, index) => {
        const [x, y, width, height] = pred.bbox;
        ctx.strokeStyle = '#00FFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
        let labelText = `${pred.class} (${(pred.score * 100).toFixed(1)}%)`;
        if (matchedDetections[index]) {
          labelText = `${matchedDetections[index].label} (${(matchedDetections[index].similarity * 100).toFixed(1)}%)`;
        }
        ctx.fillStyle = '#00FFFF';
        const textWidth = ctx.measureText(labelText).width;
        ctx.fillRect(x, y, textWidth + 8, 20);
        ctx.fillStyle = '#000000';
        ctx.fillText(labelText, x + 4, y + 2);
      });
    }
  };

  // Fattori di scala per gli overlay HTML (se necessari)
  const getScalingFactors = () => {
    if (!canvasRef.current) return { scaleX: 1, scaleY: 1 };
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = rect.width / canvasRef.current.width;
    const scaleY = rect.height / canvasRef.current.height;
    return { scaleX, scaleY };
  };

  return (
    <div style={{ position: 'relative' }}>
      {loadingModel && <div>Caricamento modelli...</div>}
      {errorMsg && <div style={{ color: 'red' }}>{errorMsg}</div>}
      {/* Video nascosto, usato per il feed */}
      <video ref={videoRef} style={{ display: 'none' }} playsInline muted />
      {/* Canvas per visualizzare il live feed e le annotazioni */}
      <canvas ref={canvasRef} style={{ width: '100%', maxHeight: '80vh', background: '#eee' }} />
      {/* Modal interattivo per i dettagli, se necessario */}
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

export default InteractiveObjectDetectionFewShot;
