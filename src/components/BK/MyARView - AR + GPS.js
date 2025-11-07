import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import ModalAlbero from './ModalAlbero';
import MyMapParco from './MyMapParco';

// Funzione per calcolare la media circolare degli angoli (non utilizzata qui)
function computeCircularMean(angles) {
  let sumSin = 0, sumCos = 0;
  angles.forEach(a => {
    const rad = (a * Math.PI) / 180;
    sumSin += Math.sin(rad);
    sumCos += Math.cos(rad);
  });
  const avgRad = Math.atan2(sumSin, sumCos);
  let avgDeg = (avgRad * 180) / Math.PI;
  return (avgDeg + 360) % 360;
}

const MyARView = ({ currentLang }) => {
	const debugHideCamera = false;
  // Refs per video, canvas e per il filtro Kalman
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const kalmanEstimateRef = useRef(0);
  const kalmanErrorCovRef = useRef(1);

  // Stati
  const [trees, setTrees] = useState([]);
  const [selectedTree, setSelectedTree] = useState(null);
  const [treeDetails, setTreeDetails] = useState(null);
  const [userPosition, setUserPosition] = useState(null);
  const [cameraAngle, setCameraAngle] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [arMarkers, setArMarkers] = useState([]);
  const [sensorsActive, setSensorsActive] = useState(false);

  // Parametri per il filtro Kalman
  const Q = 0.1; // rumore di processo
  const R = 5;   // rumore di misura

  // Parametri per il calcolo dei marker AR (valori realistici)
  const FOV = 30; // Campo visivo: 30° (±15°)
  const distanceThreshold = 60; // 60 metri

  // Helper per rilevare iOS
  const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);

  // Pulsante per attivare i sensori su iOS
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
      // Fase di previsione: incremento della covarianza
      kalmanErrorCovRef.current += Q;
      // Calcolo del guadagno di Kalman
      const K = kalmanErrorCovRef.current / (kalmanErrorCovRef.current + R);
      // Aggiornamento della stima
      kalmanEstimateRef.current = kalmanEstimateRef.current + K * (measurement - kalmanEstimateRef.current);
      // Aggiornamento della covarianza
      kalmanErrorCovRef.current = (1 - K) * kalmanErrorCovRef.current;
      // Imposta il nuovo cameraAngle
      setCameraAngle(kalmanEstimateRef.current);
      console.log("Kalman updated angle:", kalmanEstimateRef.current);
    }
  };

  // Ottieni il live feed della fotocamera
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

  // Disegna il video sul canvas per forzare la composizione in un unico layer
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

  // Recupera le piante da Firestore
  useEffect(() => {
    const fetchTrees = async () => {
      try {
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

  // Aggiorna la posizione dell'utente tramite Geolocation API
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

  // Su Android, attiva automaticamente i sensori
  useEffect(() => {
    if (!sensorsActive && !isIOS()) {
      window.addEventListener('deviceorientation', handleOrientation, true);
      setSensorsActive(true);
    }
  }, [sensorsActive]);
  
  // Calcola marker AR basati su FOV e distanza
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
          if (((bearing - cameraAngle + 360) % 360) > 180) offsetX = -offsetX;
          const posX = screenWidth / 2 + offsetX;
          const posY = window.innerHeight * 0.2;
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

  // Funzioni duplicate getDistance e getBearing sono qui per eventuali necessità:
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(Δφ/2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };
  
  const getBearing = (lat1, lon1, lat2, lon2) => {
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const λ1 = lon1 * Math.PI / 180;
    const λ2 = lon2 * Math.PI / 180;
    const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
    let θ = (Math.atan2(y, x) * 180) / Math.PI;
    return (θ + 360) % 360;
  };
  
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
      {/* Canvas per mostrare il video */}
      <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }} />
      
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
      
      {/* Video: nascosto perché il video è disegnato sul canvas */}
      {!debugHideCamera && (
        <video ref={videoRef} autoPlay playsInline webkit-playsinline="true" muted style={{ display: 'none' }} />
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
        <ModalAlbero tree={selectedTree} details={treeDetails} onClose={() => setSelectedTree(null)} />
      )}
      
      {/* Mini-mappa in basso */}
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
        <MyMapParco currentLang={currentLang} miniMap={true} userPosition={userPosition} />
      </div>
    </div>
  );
};

export default MyARView;
