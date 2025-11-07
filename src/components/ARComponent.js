import React, { useEffect, useState } from 'react';

// Dati del punto di interesse: l'albero posizionato esattamente alle tue coordinate
const plantsData = [
  {
    id: 1,
    name: 'Quercia Millenaria',
    lat: 45.079333, // stesso valore della tua latitudine
    lon: 7.697034,  // stesso valore della tua longitudine
    radius: 20,     // raggio in metri per attivare il contenuto AR
    description: 'Quercia secolare situata esattamente alla tua posizione, con una storia ricca e particolarità uniche.'
  },
];

const ARComponent = () => {
  const [position, setPosition] = useState({ lat: null, lon: null });
  const [activePlants, setActivePlants] = useState([]);

  // Funzione per verificare quali punti di interesse sono entro il raggio di attivazione
  const checkProximity = (lat, lon) => {
    const nearbyPlants = plantsData.filter((plant) => {
      // Calcolo approssimativo della distanza in metri
      const distance = Math.sqrt(
        Math.pow((plant.lat - lat) * 111139, 2) +
        Math.pow((plant.lon - lon) * 111139, 2)
      );
      return distance <= plant.radius;
    });
    setActivePlants(nearbyPlants);
  };

  // Monitoraggio della posizione in tempo reale
  useEffect(() => {
    if ('geolocation' in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPosition({ lat: latitude, lon: longitude });
          checkProximity(latitude, longitude);
        },
        (error) => console.error('Errore di geolocalizzazione:', error),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  return (
    <div>
      {/* Scena AR con A-Frame e AR.js (incluso tramite CDN nel file public/index.html) */}
      <a-scene embedded arjs="sourceType: webcam; debugUIEnabled: false;">
        {activePlants.length > 0 ? (
          // Se il punto di interesse è attivo, mostra le informazioni AR relative
          activePlants.map((plant) => (
            <a-entity key={plant.id} position="0 0 0">
              <a-text value={`Storia di ${plant.name}`} position="0 1 0"></a-text>
              {/* Ulteriori elementi AR, come modelli 3D o immagini, possono essere aggiunti qui */}
            </a-entity>
          ))
        ) : (
          // Se non c'è un punto di interesse attivo, mostra un marker di esempio
          <a-marker preset="hiro">
            <a-box position="0 0.5 0" material="color: red;"></a-box>
          </a-marker>
        )}
        <a-entity camera></a-entity>
      </a-scene>

      {/* Visualizzazione della posizione attuale per il debug */}
      <div>
        <h4>Posizione attuale:</h4>
        <p>Latitudine: {position.lat || 'in attesa...'}</p>
        <p>Longitudine: {position.lon || 'in attesa...'}</p>
      </div>
    </div>
  );
};

export default ARComponent;
