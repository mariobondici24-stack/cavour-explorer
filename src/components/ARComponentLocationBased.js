import React, { useEffect, useState } from 'react';

const ARComponentLocationBased = () => {
  const [position, setPosition] = useState({ lat: null, lon: null });

  // Rilevamento della posizione corrente per eventuale debug
  useEffect(() => {
    if ('geolocation' in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPosition({ lat: latitude, lon: longitude });
        },
        (error) => console.error('Errore di geolocalizzazione:', error),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  return (
    <div>
      {/* Scena AR basata su location-based AR */}
      <a-scene
        vr-mode-ui="enabled: false"
        embedded
        arjs="trackingMethod: best;"
      >
        {/* Posizioniamo l'albero (Quercia Millenaria) direttamente alle coordinate specificate */}
        <a-entity
          gps-entity-place="latitude: 45.079333; longitude: 7.697034;"
          name="Quercia Millenaria"
        >
          <a-text
            value="Storia di Quercia Millenaria"
            scale="10 10 10"
            color="red"
            align="center"
          ></a-text>
          {/* Puoi aggiungere ulteriori elementi AR (modelli 3D, immagini, etc.) qui */}
        </a-entity>
        {/* Fotocamera che utilizza gps-camera per allineare la vista all'ambiente reale */}
        <a-camera gps-camera rotation-reader></a-camera>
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

export default ARComponentLocationBased;
