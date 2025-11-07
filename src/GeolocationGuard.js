import React, { useState, useEffect } from 'react';
import './GeolocationGuard.css'; // Assicurati di avere il CSS per lo stile

const GeolocationGuard = ({ children }) => {
  const [isAllowed, setIsAllowed] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [lastPosition, setLastPosition] = useState(null);
  const MIN_DISTANCE_THRESHOLD = 20; // Soglia di 20 metri (regolabile)

  useEffect(() => {
    // Controllo del tipo di dispositivo (desktop o mobile)
    const userAgent = navigator.userAgent;
    const isMobile = /iPhone|iPad|iPod|Android/i.test(userAgent);

    if (!isMobile) {
      setIsDesktop(true); // Se non è un dispositivo mobile
    } else {
      setIsDesktop(false);
    }

    if (navigator.geolocation && !isDesktop) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLon = position.coords.longitude;

          // Latitudine e Longitudine del Castello di Santena
          const castleLat = 45.079278;
          const castleLon = 7.696977;
          const allowedRadius = 0.2; // Raggio di 200 metri per coprire l'area desiderata

          const distance = calculateDistance(userLat, userLon, castleLat, castleLon);

          if (distance <= allowedRadius) {
            setIsAllowed(true);  
          } else {
            setIsAllowed(false); 
          }

          if (!lastPosition || getDistance(lastPosition, position) > MIN_DISTANCE_THRESHOLD) {
            setLastPosition(position); 
          }
        },
        (error) => {
          console.error('Errore nella geolocalizzazione:', error);
          setIsError(true); 
        },
        {
          enableHighAccuracy: false, 
          maximumAge: 10000,         
          timeout: 5000              
        }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    } else if (isDesktop) {
      setIsAllowed(false); // Non permetti l'uso su desktop
    }
  }, [lastPosition, isDesktop]);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      0.5 -
      Math.cos(dLat) / 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * (1 - Math.cos(dLon)) / 2;
    return R * 2 * Math.asin(Math.sqrt(a));
  };

  const getDistance = (pos1, pos2) => {
    const R = 6371;
    const dLat = (pos2.coords.latitude - pos1.coords.latitude) * Math.PI / 180;
    const dLon = (pos2.coords.longitude - pos1.coords.longitude) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(pos1.coords.latitude * Math.PI / 180) * Math.cos(pos2.coords.latitude * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000;
  };

  if (isDesktop) {
    return (
      <div className="geo-error-box">
        <img src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png" alt="Logo" className="geo-logo" />
        <h1 className="loading-text">
            Cavour <span className="app-title-explorer">explorer</span>
          </h1>
		<p>Questa applicazione può essere utilizzata solo su dispositivi mobili. Per ulteriori informazioni, rivolgiti al personale del Memoriale Cavour.</p>
		<p>This application can only be used on mobile devices. For more information, please contact the staff at the Cavour Memorial.</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="geo-error-box">
        <img src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png" alt="Logo" className="geo-logo" />
        <h1 className="loading-text">
            Cavour <span className="app-title-explorer">explorer</span>
          </h1>
		<p>Per utilizzare questa applicazione chiedi istruzioni al personale del Memoriale Cavour. </p>
		<p>To use this application, please ask for instructions from the staff at the Cavour Memorial.</p>
      </div>
    );
  }

  if (!isAllowed) {
    return (
      <div className="geo-error-box">
        <img src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png" alt="Logo" className="geo-logo" />
        <h1 className="loading-text">
            Cavour <span className="app-title-explorer">explorer</span>
          </h1>
		<p>Non ti trovi nell'area autorizzata per accedere a questa applicazione. Per maggiori informazioni rivolgiti al personale del Memoriale Cavour.</p>
		<p>You are not in the authorized area to access this application. For more information, please contact the staff at the Cavour Memorial.</p>
      </div>
    );
  }

  return <>{children}</>;
};

export default GeolocationGuard;
