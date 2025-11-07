import React, { useState, useRef } from 'react';
import { FaCamera } from 'react-icons/fa';

/**
 * PlantScanner
 * Componente per scattare o fare l’upload di una foto di una pianta
 * e inviare l’immagine a Plant.id (API v2) per l’identificazione.
 * Props:
 *   - apiKey: string (chiave API di Plant.id)
 *   - scanLabel: string (testo da mostrare sul pulsante)
 *   - loadingLabel: string (testo da mostrare durante il caricamento)
 *   - onResult: function(suggestion) => void  callback invocato con il risultato
 *   - onError?: function(error) => void  callback invocato in caso di errore
 */
export default function PlantScanner({ apiKey, scanLabel, lang, loadingLabel, onResult, onError }) {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Apri picker/camera
  const openCamera = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
      fileInputRef.current.click();
    }
  };

  // Gestisce file change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result.split(',')[1];
      identifyPlant(base64data);
    };
    reader.readAsDataURL(file);
  };

  // Chiamata all’API Plant.id
  const identifyPlant = async (base64Image) => {
    setLoading(true);
    try {
      const response = await fetch('https://api.plant.id/v2/identify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': apiKey,
        },
        body: JSON.stringify({
          images: [base64Image],
          modifiers: ['crops_fast', 'similar_images'],
          plant_language: lang,
          plant_details: ['common_names', 'wiki_description', 'url'],
        }),
      });
      if (!response.ok) {
        throw new Error(`Plant.id API error: ${response.status}`);
      }
      const data = await response.json();
      const suggestion = Array.isArray(data.suggestions) ? data.suggestions[0] : null;
      if (!suggestion) throw new Error('Nessun suggerimento ricevuto');
      onResult && onResult(suggestion);
    } catch (err) {
      onError && onError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="plant-scanner">
      <input
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <button
        className="btn-scan"
        onClick={openCamera}
        disabled={loading}
      >
        <FaCamera size={20} style={{ marginRight: 8 }} />
        {(loading ? loadingLabel : scanLabel)}
      </button>
    </div>
  );
}