import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import ModalAlbero from './ModalAlbero';
import MyMapParco from './MyMapParco';  // <-- Import corretto del componente mappa

// Definiamo la variabile debugHideCamera (true = nasconde il video, false = mostra)
const debugHideCamera = false;

// Se vuoi un angolo di default in caso i sensori non funzionino su iOS
const DEFAULT_CAMERA_ANGLE = 0;

// Helper per rilevare iOS
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);

const ARHybridView = ({ currentLang }) => {
  // Refs per video, canvas e per il filtro Kalman
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const kalmanEstimateRef = useRef(DEFAULT_CAMERA_ANGLE);
  const kalmanErrorCovRef = useRef(1);

  // Stati per dati, posizione, overlay, ecc.
  const [trees, setTrees] = useState([]);
  const [selectedTree, setSelectedTree] = useState(null);
  const [treeDetails, setTreeDetails] = useState(null);
  const [userPosition, setUserPosition] = useState(null);
  const [cameraAngle, setCameraAngle] = useState(DEFAULT_CAMERA_ANGLE);
  const [errorMsg, setErrorMsg] = useState('');
  const [arMarkers, setArMarkers] = useState([]);
  const [sensorsActive, setSensorsActive] = useState(false);

  // Parametri per il filtro Kalman
  const Q = 0.1; // Rumore di processo
  const R = 5;   // Rumore di misura

  // Parametri AR
  const FOV = 30;              // Campo visivo: 30° (±15°)
  const distanceThreshold = 60; // 60 metri

  // Attiva i sensori (su iOS è richiesta un'interazione)
  const activateSensors = async () => {
    if (isIOS() && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const response = await DeviceOrientationEvent.requestPermission();
        if (response === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation, true);
          setSensorsActive(true);
        } else {
          console.error("Permesso per i sensori negato");
        }
      } catch (err) {
        console.error("Errore richiesta permesso:", err);
      }
    } else {
      window.addEventListener('deviceorientation', handleOrientation, true);
      setSensorsActive(true);
    }
  };

  // Gestore per DeviceOrientation con filtro Kalman
  const handleOrientation = (event) => {
    if (event.alpha != null) {
      const measurement = event.alpha;
      // Aggiorna la covarianza (fase di previsione)
      kalmanErrorCovRef.current += Q;
      // Calcola il guadagno di Kalman
      const K = kalmanErrorCovRef.current / (kalmanErrorCovRef.current + R);
      // Aggiorna la stima
      kalmanEstimateRef.current = kalmanEstimateRef.current + K * (measurement - kalmanEstimateRef.current);
      // Aggiorna la covarianza
      kalmanErrorCovRef.current = (1 - K) * kalmanErrorCovRef.current;
      // Imposta il nuovo valore
      setCameraAngle(kalmanEstimateRef.current);
      console.log("Kalman updated angle:", kalmanEstimateRef.current);
    }
  };

  // Ottieni il video dalla fotocamera
  useEffect(() => {
    const getCameraStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (error) {
        setErrorMsg("Errore nell'accesso alla fotocamera");
        console.error("Camera error:", error);
      }
    };
    getCameraStream();
  }, []);

  // Disegna il video sul canvas (composizione in un unico layer)
  useEffect(() => {
    let animationFrameId;
    const drawVideo = () => {
      if (videoRef.current && canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      }
      animationFrameId = requestAnimationFrame(drawVideo);
    };
    drawVideo();
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Recupera i dati delle piante da Firestore
  useEffect(() => {
    const fetchTrees = async () => {
      try {
        const { collection, getDocs } = await import('firebase/firestore'); // se necessario dynamic import
        const treesCollection = collection(db, "alberi_parco");
        const snapshot = await getDocs(treesCollection);
        const treeData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTrees(treeData);
        console.log("Trees fetched:", treeData);
      } catch (error) {
        console.error("Errore nel caricamento degli alberi:", error);
      }
    };
    fetchTrees();
  }, []);

  // Ottieni la posizione dell'utente
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const p = { lat: latitude, lng: longitude };
          setUserPosition(p);
          console.log("User position:", p);
        },
        (err) => console.error("Geolocation error:", err.message),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 3000 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // Attiva automaticamente i sensori su Android
  useEffect(() => {
    if (!sensorsActive && !isIOS()) {
      window.addEventListener('deviceorientation', handleOrientation, true);
      setSensorsActive(true);
    }
  }, [sensorsActive]);

  // Se su iOS i sensori non vengono attivati, rimane DEFAULT_CAMERA_ANGLE
  // In tal caso i marker AR non verranno aggiornati dinamicamente
  // ma almeno verrà visualizzato un posizionamento "statico".
  useEffect(() => {
    if (!sensorsActive && isIOS()) {
      console.warn("Sensori non attivi su iOS, utilizzando default cameraAngle:", DEFAULT_CAMERA_ANGLE);
      setCameraAngle(DEFAULT_CAMERA_ANGLE);
    }
  }, [sensorsActive]);

  // Calcolo dei marker AR in base a FOV, bearing, e distanza
  useEffect(() => {
    const markers = [];
    if (userPosition && trees.length > 0) {
      trees.forEach(tree => {
        const bearing = getBearing(userPosition.lat, userPosition.lng, tree.latitudine, tree.longitudine);
        let diff = Math.abs(bearing - cameraAngle);
        if (diff > 180) diff = 360 - diff;
        const distance = getDistance(userPosition.lat, userPosition.lng, tree.latitudine, tree.longitudine);
        console.log(`Tree ${tree.id}: bearing=${bearing.toFixed(2)}°, cameraAngle=${cameraAngle.toFixed(2)}°, diff=${diff.toFixed(2)}°, distance=${distance.toFixed(2)}m`);
        if (diff <= FOV / 2 && distance <= distanceThreshold) {
          const screenWidth = window.innerWidth;
          let offsetX = (diff / (FOV / 2)) * (screenWidth / 2);
          // Se l'oggetto è a sinistra/destra
          if (((bearing - cameraAngle + 360) % 360) > 180) {
            offsetX = -offsetX;
          }
          const posX = (screenWidth / 2) + offsetX;
          const posY = window.innerHeight * 0.2; // Altezza fissa (20% dall'alto)
          markers.push({
            id: tree.id,
            name: tree[`nome_${currentLang}`] || tree.nome,
            slug: tree[`slug_${currentLang}`] || tree.slug,
            posX,
            posY,
          });
        }
      });
    }
    setArMarkers(markers);
    console.log("AR markers computed:", markers);
  }, [userPosition, trees, cameraAngle, currentLang]);

  // Funzioni per distanza e bearing
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getBearing = (lat1, lon1, lat2, lon2) => {
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const λ1 = (lon1 * Math.PI) / 180;
    const λ2 = (lon2 * Math.PI) / 180;
    const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
    let θ = (Math.atan2(y, x) * 180) / Math.PI;
    return (θ + 360) % 360;
  };

  // Apertura di un modal con dettagli della pianta
  const openTreeDetails = async (treeSlug) => {
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${treeSlug}&_embed`
      );
      if (response.data && response.data.length > 0) {
        const treeData = response.data[0];
        setTreeDetails(treeData);
        setSelectedTree({ nome: treeData.title.rendered });
      } else {
        console.error("No page found for slug:", treeSlug);
      }
    } catch (error) {
      console.error("Error fetching details:", error);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      {/* Canvas per visualizzare il live feed */}
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}
      />

      {/* Overlay AR: icone sopra il canvas */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: 'calc(100% - 30vh)',
        zIndex: 10,
        transform: 'translate3d(0,0,0)',
      }}>
        {arMarkers.map(marker => (
          <div key={marker.id}
            style={{
              position: 'absolute',
              left: marker.posX,
              top: marker.posY,
              transform: 'translate(-50%, -50%)',
              cursor: 'pointer',
            }}
            onClick={() => openTreeDetails(marker.slug)}
          >
            <img src="/images/tree-marker.png" alt={marker.name} style={{ width: '50px', height: '50px' }} />
          </div>
        ))}
      </div>

      {/* Video: nascosto (disegnato sul canvas) */}
      {!debugHideCamera && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          webkit-playsinline="true"
          muted
          style={{ display: 'none' }}
        />
      )}

      {/* Pulsante per attivare i sensori su iOS (se non attivi) */}
      {!sensorsActive && isIOS() && (
        <button
          style={{
            position: 'absolute',
            zIndex: 3000,
            top: '10%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 20px',
            fontSize: '16px',
          }}
          onClick={activateSensors}
        >
          Attiva AR
        </button>
      )}

      {/* Messaggio di errore */}
      {errorMsg && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          background: 'red',
          color: 'white',
          padding: '10px',
          textAlign: 'center',
          zIndex: 2000,
        }}>
          {errorMsg}
        </div>
      )}

      {/* Modal per i dettagli */}
      {selectedTree && (
        <ModalAlbero
          tree={selectedTree}
          details={treeDetails}
          onClose={() => setSelectedTree(null)}
        />
      )}

      {/* Mini-mappa in basso (opzionale) */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: '30vh',
        zIndex: 15,
        borderTop: '2px solid rgba(255,255,255,0.7)',
        background: 'rgba(0,0,0,0.3)',
        overflow: 'hidden',
      }}>
        {/* Esempio: import MyMapParco e passare userPosition se desideri la mini-mappa */}
        <MyMapParco currentLang={currentLang} miniMap={true} userPosition={userPosition} />
      </div>
    </div>
  );
};

export default ARHybridView;
