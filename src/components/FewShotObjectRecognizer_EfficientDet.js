import React, { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import '@tensorflow/tfjs';

// Tenta di impostare il flag WEBGL_PACK_INT32 se supportato
try {
  tf.env().set('WEBGL_PACK_INT32', false);
} catch (err) {
  console.warn("WEBGL_PACK_INT32 flag non registrato, salto la sua impostazione.");
}

// Costanti per i threshold
const DETECTION_THRESHOLD = 0.2; // Soglia per filtrare le predizioni in base ai punteggi (ridotta da 0.5)
const SIMILARITY_THRESHOLD = 0.4; // Soglia per il confronto degli embedding (puoi abbassarla se necessario)

const cosineSimilarity = (vecA, vecB) => {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const normA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const normB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (normA * normB);
};

const clampBBox = (x, y, width, height, maxWidth, maxHeight) => {
  const startX = Math.max(0, Math.floor(x));
  const startY = Math.max(0, Math.floor(y));
  const w = Math.min(Math.floor(width), maxWidth - startX);
  const h = Math.min(Math.floor(height), maxHeight - startY);
  return [startX, startY, w, h];
};

const FewShotObjectRecognizer_EfficientDet = (props) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Stati per i modelli e il loro caricamento
  const [detector, setDetector] = useState(null);
  const [featureModel, setFeatureModel] = useState(null);
  const [loadingModel, setLoadingModel] = useState(true);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  // Stati per il dataset di riferimento
  const [referenceEmbeddings, setReferenceEmbeddings] = useState([]);
  const [datasetLoaded, setDatasetLoaded] = useState(false);

  // Stati per le predizioni e riconoscimento degli oggetti
  const [matchedDetections, setMatchedDetections] = useState({});
  const [recognizedLabel, setRecognizedLabel] = useState('Nessun oggetto riconosciuto');
  const [errorMsg, setErrorMsg] = useState('');

  // Variabili per debounce aggiornamento etichetta
  const lastUpdatedLabel = useRef('');
  const lastUpdateTime = useRef(0);
  const DEBOUNCE_MS = 5000;

  // Flag per debugging: bottone per togglare visualizzazione video
  const [debug] = useState(true);

  // URL del modello convertito (assicurati che sia in public/models/efficientdet_tfjs_model/)
  const MODEL_URL = `${process.env.PUBLIC_URL}/models/efficientdet_tfjs_model/model.json`;

  useEffect(() => {
    const loadModels = async () => {
      try {
        console.log("Caricamento modello EfficientDet da:", MODEL_URL);
        const loadedDetector = await tf.loadGraphModel(MODEL_URL);
        console.log("Modello EfficientDet caricato:", loadedDetector);
        // Wrappa il modello con un metodo detect
        loadedDetector.detect = async (videoElement) => {
          const inputTensor = tf.browser.fromPixels(videoElement);
          console.log("Input tensor shape:", inputTensor.shape);
          const resized = tf.image.resizeBilinear(inputTensor, [512, 512]);
          console.log("Resized tensor shape:", resized.shape, "Tipo:", resized.dtype);
          const resizedInt = resized.cast('int32');
          console.log("Tipo dopo cast a int32:", resizedInt.dtype);
          const batched = resizedInt.expandDims(0);
          console.log("Batched shape:", batched.shape);
          const outputs = await loadedDetector.executeAsync(batched);
          console.log("Outputs ricevuti:", outputs);
          // Supponiamo che outputs sia un array: [boxes, scores, classes, num_detections]
          const detectionBoxes = outputs[0].arraySync();
          const detectionScores = outputs[1].arraySync();
          const detectionClasses = outputs[2].arraySync();
          const numDetections = outputs[3].arraySync();
          const predictions = [];
          const videoWidth = videoElement.videoWidth;
          const videoHeight = videoElement.videoHeight;
          for (let i = 0; i < numDetections[0]; i++) {
            if (detectionScores[0][i] < DETECTION_THRESHOLD) continue;
            const box = detectionBoxes[0][i]; // [ymin, xmin, ymax, xmax]
            const x = box[1] * videoWidth;
            const y = box[0] * videoHeight;
            const width = (box[3] - box[1]) * videoWidth;
            const height = (box[2] - box[0]) * videoHeight;
            predictions.push({
              bbox: [x, y, width, height],
              score: detectionScores[0][i],
              class: detectionClasses[0][i]
            });
          }
          tf.dispose([
            inputTensor,
            resized,
            resizedInt,
            batched,
            outputs[0],
            outputs[1],
            outputs[2],
            outputs[3]
          ]);
          console.log("Predizioni elaborate:", predictions);
          return predictions;
        };
        setDetector(loadedDetector);
      } catch (err) {
        console.error("Errore nel caricamento di EfficientDet:", err);
        setErrorMsg("Errore nel caricamento di EfficientDet.");
      }
      try {
        console.log("Caricamento modello MobileNet per l'estrazione degli embedding");
        const loadedMobileNet = await mobilenet.load();
        setFeatureModel(loadedMobileNet);
        console.log("Modello MobileNet caricato:", loadedMobileNet);
      } catch (err) {
        console.error("Errore nel caricamento di MobileNet:", err);
        setErrorMsg("Errore nel caricamento di MobileNet.");
      }
      setLoadingModel(false);
      setModelsLoaded(true);
    };
    loadModels();
  }, [MODEL_URL]);

  // Carica il dataset degli embeddings
  useEffect(() => {
    const loadDataset = async () => {
      try {
        console.log("Caricamento dataset degli embeddings");
        const response = await fetch(`${process.env.PUBLIC_URL}/embeddings_dataset.json`);
        const data = await response.json();
        setReferenceEmbeddings(data);
        console.log("Dataset caricato:", data);
        setDatasetLoaded(true);
      } catch (err) {
        console.error("Errore nel caricamento del dataset:", err);
      }
    };
    loadDataset();
  }, []);

  // Avvio del live feed della fotocamera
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
          console.log("Camera stream avviato.");
        }
      } catch (error) {
        console.error("Errore nell'accesso alla fotocamera:", error);
        setErrorMsg("Errore nell'accesso alla fotocamera: " + error.message);
      }
    };
    getCameraStream();
  }, []);

  // Esegue l'inferenza a intervalli regolari
  useEffect(() => {
    let detectInterval;
    if (detector && videoRef.current) {
      detectInterval = setInterval(async () => {
        await runDetection();
      }, 1000);
    }
    return () => {
      if (detectInterval) clearInterval(detectInterval);
    };
  }, [detector, featureModel, referenceEmbeddings]);

  // Funzione per eseguire il rilevamento e confrontare gli embeddings (few-shot)
  const runDetection = async () => {
    if (!detector || !videoRef.current || videoRef.current.readyState !== 4) return;
    try {
      const predictions = await detector.detect(videoRef.current);
      console.log("Predizioni dal modello EfficientDet:", predictions);
      const currentMatches = {};
      for (let i = 0; i < predictions.length; i++) {
        const pred = predictions[i];
        const embedding = await extractEmbeddingFromBBox(pred.bbox);
        if (embedding && referenceEmbeddings.length > 0) {
          let bestMatch = null;
          let bestSimilarity = -1;
          referenceEmbeddings.forEach(ref => {
            const embArray = ref.embeddings && Array.isArray(ref.embeddings)
              ? ref.embeddings
              : (ref.embedding ? [ref.embedding] : []);
            let maxSim = -1;
            embArray.forEach(emb => {
              const sim = cosineSimilarity(embedding, emb);
              if (sim > maxSim) maxSim = sim;
            });
            if (maxSim > bestSimilarity) {
              bestSimilarity = maxSim;
              bestMatch = ref;
            }
          });
          if (bestSimilarity >= SIMILARITY_THRESHOLD && bestMatch) {
            currentMatches[i] = {
              label: bestMatch.id,
              similarity: bestSimilarity,
              categoria: bestMatch.categoria,
            };
            console.log(`Detection ${i} matched with ${bestMatch.id} (${bestSimilarity})`);
          }
        }
      }
      setMatchedDetections(currentMatches);

      let aggregatedLabel = "Nessun oggetto riconosciuto";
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
        aggregatedLabel = bestOverallMatch.categoria &&
          bestOverallMatch.categoria.toLowerCase() !== "albero"
          ? "Non albero"
          : `${bestOverallMatch.label} (${Math.round(bestOverallSim * 100)}%)`;
      }
      const now = Date.now();
      const normNewLabel = aggregatedLabel.trim().toLowerCase();
      if (normNewLabel !== lastUpdatedLabel.current || (now - lastUpdateTime.current >= DEBOUNCE_MS)) {
        lastUpdatedLabel.current = normNewLabel;
        lastUpdateTime.current = now;
        setRecognizedLabel(aggregatedLabel);
        if (props.onRecognize) props.onRecognize(aggregatedLabel);
      }
      drawPredictions(predictions);
    } catch (err) {
      console.error("Error during detection:", err);
    }
  };

  // Funzione per estrarre l'embedding dalla ROI usando MobileNet, replicando il preprocessing di EmbeddingExtractor.js
  const extractEmbeddingFromBBox = async (bbox) => {
    if (!featureModel || !videoRef.current) return null;
    const [x, y, width, height] = bbox;
    const fullFrame = tf.browser.fromPixels(videoRef.current);
    const maxWidth = fullFrame.shape[1];
    const maxHeight = fullFrame.shape[0];
    const [startX, startY, w, h] = clampBBox(x, y, width, height, maxWidth, maxHeight);
    if (w <= 0 || h <= 0) {
      console.warn("Bounding box fuori dai limiti o nullo, salto l'estrazione.");
      tf.dispose(fullFrame);
      return null;
    }
    const cropped = fullFrame.slice([startY, startX, 0], [h, w, 3]);
    const resized = tf.image.resizeBilinear(cropped, [224, 224]);
    const normalized = resized.toFloat().div(tf.scalar(127.5)).sub(tf.scalar(1));
    const batched = normalized.expandDims(0);
    const activation = featureModel.infer(batched, 'conv_preds');
    const embeddingArray = await activation.data();
    tf.dispose([fullFrame, cropped, resized, normalized, batched, activation]);
    return Array.from(embeddingArray);
  };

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
        if (matchedDetections && matchedDetections[index]) {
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

  const toggleVideoDisplay = () => {
    if (videoRef.current) {
      videoRef.current.style.display =
        videoRef.current.style.display === "none" ? "block" : "none";
    }
  };

  return (
    <div style={{ position: "relative" }}>
      {loadingModel && <div>Caricamento modelli...</div>}
      {!loadingModel && modelsLoaded && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            backgroundColor: "rgba(0,255,0,0.5)",
            padding: "5px",
            borderRadius: "5px"
          }}
        >
          Modelli Caricati
        </div>
      )}
      {datasetLoaded ? (
        <div
          style={{
            position: "absolute",
            bottom: "10px",
            left: "10px",
            backgroundColor: "rgba(255,255,255,0.8)",
            padding: "5px",
            borderRadius: "5px"
          }}
        >
          Dataset Caricato
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            bottom: "10px",
            left: "10px",
            backgroundColor: "rgba(255,255,255,0.8)",
            padding: "5px",
            borderRadius: "5px"
          }}
        >
          Caricamento dataset...
        </div>
      )}
      {errorMsg && <div style={{ color: "red" }}>{errorMsg}</div>}
      {debug && (
        <button
          style={{
            position: "absolute",
            top: "50px",
            right: "10px",
            zIndex: 10
          }}
          onClick={toggleVideoDisplay}
        >
          Toggle Video
        </button>
      )}
      <video ref={videoRef} style={{ display: "none" }} playsInline muted />
      <canvas
        ref={canvasRef}
        style={{ width: "100%", maxHeight: "80vh", background: "#eee" }}
      />
      <div
        style={{
          position: "absolute",
          top: "10px",
          left: "10px",
          backgroundColor: "rgba(0,0,0,0.5)",
          color: "white",
          padding: "5px",
          borderRadius: "5px"
        }}
      >
        {recognizedLabel}
      </div>
    </div>
  );
};

export default FewShotObjectRecognizer_EfficientDet;
