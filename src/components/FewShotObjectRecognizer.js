// FewShotObjectRecognizer.js
import React, { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs';

const SIMILARITY_THRESHOLD = 0.8; // Regola questa soglia empiricamente

// Funzione per calcolare la cosine similarity tra due vettori
const cosineSimilarity = (vecA, vecB) => {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const normA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const normB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (normA * normB);
};

// Funzione per clamped bounding box: garantisce che il ritaglio non ecceda i limiti dell'immagine
const clampBBox = (x, y, width, height, maxWidth, maxHeight) => {
  let startX = Math.max(0, Math.floor(x));
  let startY = Math.max(0, Math.floor(y));
  let w = Math.min(Math.floor(width), maxWidth - startX);
  let h = Math.min(Math.floor(height), maxHeight - startY);
  return [startX, startY, w, h];
};

const FewShotObjectRecognizer = (props) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [cocoModel, setCocoModel] = useState(null);
  const [featureModel, setFeatureModel] = useState(null);
  const [detections, setDetections] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingModel, setLoadingModel] = useState(true);
  const [referenceEmbeddings, setReferenceEmbeddings] = useState([]);
  // In questo aggiornamento ci aspettiamo che ogni riferimento del dataset abbia:
  // "id": stringa identificativa,
  // "categoria": ad esempio "albero" o "non albero",
  // "embeddings": un array di embedding (array di numeri), derivati da più foto.
  const [matchedDetections, setMatchedDetections] = useState({}); // mapping: detection index -> { label, similarity }
  const [recognizedLabel, setRecognizedLabel] = useState('Nessun oggetto riconosciuto');

  // ----------------------------------------------------
  // Logica di debounce per aggiornare recognizedLabel meno frequentemente
  const lastUpdatedLabel = useRef('');
  const lastUpdateTime = useRef(0);
  const DEBOUNCE_MS = 5000;
  // ----------------------------------------------------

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

  // Carica il file degli embeddings di riferimento dalla cartella public
  useEffect(() => {
    const loadReferenceEmbeddings = async () => {
      try {
        const response = await fetch(`${process.env.PUBLIC_URL}/embeddings_dataset.json`);
        const data = await response.json();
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
          console.log('Camera stream started.');
        }
      } catch (error) {
        console.error('Camera error:', error);
        setErrorMsg('Errore nell\'accesso alla fotocamera.');
      }
    };
    getCameraStream();
  }, []);

  // Esegui l'inferenza ogni 1000ms
  useEffect(() => {
    let detectInterval;
    if (cocoModel && videoRef.current) {
      detectInterval = setInterval(async () => {
        await runDetection();
      }, 1000);
    }
    return () => {
      if (detectInterval) clearInterval(detectInterval);
    };
  }, [cocoModel, featureModel, referenceEmbeddings]);

  // Funzione per eseguire l'inferenza con COCO-SSD e il confronto few-shot con strategia di aggregazione
  const runDetection = async () => {
    if (!cocoModel || !videoRef.current || videoRef.current.readyState !== 4) return;
    try {
      const predictions = await cocoModel.detect(videoRef.current);
      console.log('Predictions from COCO-SSD:', predictions);
      setDetections(predictions);
      
      const currentMatches = {};
      
      // Per ciascuna predizione: estrai l'embedding dalla ROI e confronta con il dataset
      for (let i = 0; i < predictions.length; i++) {
        const pred = predictions[i];
        console.log(`Processing detection ${i}:`, pred);
        const embedding = await extractEmbeddingFromBBox(pred.bbox);
        console.log(`Embedding for detection ${i}:`, embedding);
        if (embedding && referenceEmbeddings.length > 0) {
          let bestMatch = null;
          let bestSimilarity = -1;
          // Itera su ciascun riferimento del dataset
          referenceEmbeddings.forEach(ref => {
            // Se il riferimento ha il campo "embeddings" (multiple foto) usalo,
            // altrimenti, se ha solo "embedding" usalo come array singolo.
            const embArray = (ref.embeddings && Array.isArray(ref.embeddings)) ? ref.embeddings :
                             (ref.embedding ? [ref.embedding] : []);
            let maxSimForRef = -1;
            embArray.forEach(emb => {
              const sim = cosineSimilarity(embedding, emb);
              console.log(`Cosine similarity for detection ${i} with ${ref.id} (embedding):`, sim);
              if (sim > maxSimForRef) {
                maxSimForRef = sim;
              }
            });
            console.log(`Best similarity for ${ref.id}:`, maxSimForRef);
            if (maxSimForRef > bestSimilarity) {
              bestSimilarity = maxSimForRef;
              bestMatch = ref;
            }
          });
          
          // Se la similarità massima è inferiore alla soglia, considera il match come "non albero"
          if (bestSimilarity >= SIMILARITY_THRESHOLD && bestMatch) {
            currentMatches[i] = { label: bestMatch.id, similarity: bestSimilarity, categoria: bestMatch.categoria };
            console.log(`Detection ${i} matched with ${bestMatch.id} at similarity ${bestSimilarity}`);
          }
        }
      }
      
      setMatchedDetections(currentMatches);
      
      // Determina il nuovo valore di recognizedLabel aggregando i match:
      // Possiamo usare il match con la massima similarità tra tutte le rilevazioni
      let aggregatedLabel = 'Nessun oggetto riconosciuto';
      let bestOverallSim = -1;
      let bestOverallMatch = null;
      Object.keys(currentMatches).forEach(key => {
        const match = currentMatches[key];
        if (match.similarity > bestOverallSim) {
          bestOverallSim = match.similarity;
          bestOverallMatch = match;
        }
      });
      if (bestOverallMatch) {
        // Usa, ad esempio, il valore arrotondato e considera la categoria
        if (bestOverallMatch.categoria && bestOverallMatch.categoria.toLowerCase() !== 'albero') {
          aggregatedLabel = 'Non albero';
        } else {
          aggregatedLabel = `${bestOverallMatch.label} (${Math.round(bestOverallSim * 100)}%)`;
        }
      }
      
      // Applica il debounce: aggiorna solo se il valore aggregato cambia sostanzialmente
      const now = Date.now();
      const normNewLabel = aggregatedLabel.trim().toLowerCase();
      if (normNewLabel === lastUpdatedLabel.current && (now - lastUpdateTime.current < DEBOUNCE_MS)) {
        return;
      }
      lastUpdatedLabel.current = normNewLabel;
      lastUpdateTime.current = now;
      
      setRecognizedLabel(aggregatedLabel);
      if (props.onRecognize) {
        props.onRecognize(aggregatedLabel);
      }
      
      drawPredictions(predictions);
    } catch (err) {
      console.error('Error during detection:', err);
    }
  };

  // Funzione per estrarre l'embedding dalla ROI definita dal bounding box
  const extractEmbeddingFromBBox = async (bbox) => {
    if (!featureModel || !videoRef.current) return null;
    const [x, y, width, height] = bbox;
    const fullFrame = tf.browser.fromPixels(videoRef.current);
    const maxWidth = fullFrame.shape[1];
    const maxHeight = fullFrame.shape[0];
    const [startX, startY, w, h] = clampBBox(x, y, width, height, maxWidth, maxHeight);
    
    if (w <= 0 || h <= 0) {
      console.warn("Bounding box fuori dai limiti o nullo, salta l'estrazione.");
      tf.dispose(fullFrame);
      return null;
    }
    
    const cropped = fullFrame.slice([startY, startX, 0], [h, w, 3]);
    const resized = tf.image.resizeBilinear(cropped, [224, 224]);
    const normalized = resized.toFloat().div(tf.scalar(127.5)).sub(tf.scalar(1));
    const batched = normalized.expandDims(0);
    // Usare "conv_preds" per estrarre embedding coerenti con quelli del dataset (estratti da EmbeddingExtractor)
    const activation = featureModel.infer(batched, 'conv_preds');
    const embeddingArray = await activation.data();
    tf.dispose([fullFrame, cropped, resized, normalized, batched, activation]);
    return Array.from(embeddingArray);
  };

  // Disegna il feed video e le annotazioni sul canvas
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

  return (
    <div style={{ position: 'relative' }}>
      {loadingModel && <div>Caricamento modelli...</div>}
      {errorMsg && <div style={{ color: 'red' }}>{errorMsg}</div>}
      {/* Nascondi il video, usiamo solo il canvas */}
      <video ref={videoRef} style={{ display: 'none' }} playsInline muted />
      {/* Canvas per il live feed e le annotazioni */}
      <canvas ref={canvasRef} style={{ width: '100%', maxHeight: '80vh', background: '#eee' }} />
      {/* Overlay per il risultato del riconoscimento */}
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        backgroundColor: 'rgba(0,0,0,0.5)',
        color: 'white',
        padding: '5px',
        borderRadius: '5px'
      }}>
        {recognizedLabel}
      </div>
      {/* Messaggio di stato per il dataset */}
      <div style={{
        position: 'absolute',
        bottom: '10px',
        left: '10px',
        backgroundColor: 'rgba(255,255,255,0.8)',
        color: 'black',
        padding: '5px',
        borderRadius: '5px'
      }}>
        {referenceEmbeddings.length > 0 
          ? 'Dataset Caricato'
          : 'Caricamento dataset...'}
      </div>
    </div>
  );
};

export default FewShotObjectRecognizer;
