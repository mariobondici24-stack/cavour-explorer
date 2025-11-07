import React, { useEffect, useRef, useState } from 'react';
// Importa il modello MobileNet
import * as mobilenet from '@tensorflow-models/mobilenet';
// Importa TUTTO il namespace tf da @tensorflow/tfjs
import * as tf from '@tensorflow/tfjs';

const EmbeddingExtractor = () => {
  const [model, setModel] = useState(null);
  const [embedding, setEmbedding] = useState(null);
  const imageRef = useRef(null);

  // Carica il modello MobileNet in modalità feature extraction
  useEffect(() => {
    const loadModel = async () => {
      try {
        const loadedModel = await mobilenet.load();
        setModel(loadedModel);
        console.log('MobileNet model loaded.');
      } catch (err) {
        console.error('Errore nel caricamento del modello:', err);
      }
    };
    loadModel();
  }, []);

  // Gestione del caricamento dell'immagine
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      imageRef.current.src = URL.createObjectURL(file);
    }
  };

  // Estrae l'embedding dall'immagine di riferimento
  const extractEmbedding = async () => {
    if (!model || !imageRef.current) {
      console.error('Modello o immagine non disponibili');
      return;
    }
    // Assicurati che l'immagine sia caricata
    await new Promise((resolve) => {
      if (imageRef.current.complete) {
        resolve();
      } else {
        imageRef.current.onload = resolve;
      }
    });

    // Preprocessa l'immagine: MobileNet richiede dimensioni 224x224 e pixel normalizzati
    const imgTensor = tf.browser.fromPixels(imageRef.current)
      .resizeBilinear([224, 224])
      .toFloat()
      .div(tf.scalar(127.5))
      .sub(tf.scalar(1));
    const batched = imgTensor.expandDims(0);
    
    // Ottieni l'embedding dal layer "conv_preds"
    const activation = model.infer(batched, 'conv_preds');
    const embeddingArray = await activation.data();
    setEmbedding(Array.from(embeddingArray));
    console.log('Embedding estratto:', embeddingArray);
  };

  // Funzione per scaricare l'embedding come file JSON
  const downloadJSON = () => {
    if (!embedding) return;
    const jsonStr = JSON.stringify(embedding, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'embedding.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h2>Estrazione Embeddings con MobileNet</h2>
      <input type="file" accept="image/*" onChange={handleImageUpload} />
      <br />
      <img
        ref={imageRef}
        alt="Immagine di riferimento"
        style={{ maxWidth: '300px', display: 'block', marginTop: '10px' }}
      />
      <br />
      <button onClick={extractEmbedding}>Estrai Embedding</button>
      {embedding && (
        <div>
          <h3>Embedding (array di numeri):</h3>
          <pre style={{ overflowX: 'auto', maxHeight: '300px' }}>
            {JSON.stringify(embedding, null, 2)}
          </pre>
          <button onClick={downloadJSON}>Scarica Embedding JSON</button>
        </div>
      )}
    </div>
  );
};

export default EmbeddingExtractor;
