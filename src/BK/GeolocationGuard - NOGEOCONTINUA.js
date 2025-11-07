import React, { useState, useEffect } from 'react';
import './GeolocationGuard.css'; // Assicurati di creare questo file CSS

const GeolocationGuard = ({ children }) => {
  const [isAllowed, setIsAllowed] = useState(null); // null until checked
  const [isError, setIsError] = useState(false);
  const [isMobile, setIsMobile] = useState(true); // Default to mobile

  useEffect(() => {
    // Controllo del dispositivo
    const checkDevice = () => {
      const userAgent = navigator.userAgent || navigator.vendor || window.opera;
      
      // Identifica se il dispositivo è mobile
      if (/android|iphone|ipad|ipod|windows phone/i.test(userAgent)) {
        setIsMobile(true); // È un dispositivo mobile
      } else {
        setIsMobile(false); // Non è un dispositivo mobile
      }
    };

    checkDevice();

    // Controllo della geolocalizzazione solo se il dispositivo è mobile
    if (isMobile && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLon = position.coords.longitude;

          // Latitudine e Longitudine del Castello di Santena
          const castleLat = 45.079278;
          const castleLon = 7.696977;
          const allowedRadius = 0.1; // Raggio in km (100 metri o più)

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
    } else if (!isMobile) {
      setIsError(true); // Se non è un dispositivo mobile, mostra errore
    }
  }, [isMobile]);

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
        <p>Questa applicazione è disponibile solo su dispositivi. Per maggiori informazioni sul suo utilizzo rivolgiti al personale del Momoriale Cavour.</p>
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
        <p>Non ti trovi nell'area autorizzata per accedere a questa applicazione. Per maggiori informazioni rivolgiti al personale del Momoriale Cavour.</p>
      </div>
    );
  }

  return <>{children}</>;
};

export default GeolocationGuard;
