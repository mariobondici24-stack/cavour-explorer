import React, { useState, useEffect } from 'react';
import './GeolocationGuard.css'; // Assicurati di creare questo file CSS

const GeolocationGuard = ({ children }) => {
  const [isAllowed, setIsAllowed] = useState(null); // null until checked
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLon = position.coords.longitude;

          // Latitudine e Longitudine del Castello di Santena
          const castleLat = 45.079278;
          const castleLon = 7.696977;
          const allowedRadius = 0.1; // Raggio in km (100 metri)

          const distance = calculateDistance(userLat, userLon, castleLat, castleLon);

          if (distance <= allowedRadius) {
            setIsAllowed(true);
          } else {
            setIsAllowed(false);
          }
        },
        (error) => {
          console.error('Errore nella geolocalizzazione:', error);
          setIsError(true);
        }
      );
    } else {
      setIsError(true);
    }
  }, []);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Raggio della Terra in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      0.5 -
      Math.cos(dLat) / 2 +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * (1 - Math.cos(dLon)) / 2;
    return R * 2 * Math.asin(Math.sqrt(a));
  };

  if (isError) {
    return (
      <div className="geo-error-box">
        <p>Devi abilitare la condivisione della tua posizione per accedere a questa applicazione.</p>
      </div>
    );
  }

  // Mentre controlliamo se l'utente è autorizzato, mostriamo un caricamento
  if (isAllowed === null) {
    return (
      <div className="geo-error-box">
        <p>Verifica della tua posizione in corso...</p>
      </div>
    );
  }

  if (!isAllowed) {
    return (
      <div className="geo-error-box">
        <p>Non ti trovi nell'area autorizzata per accedere a questa applicazione.</p>
      </div>
    );
  }

  return <>{children}</>;
};

export default GeolocationGuard;
