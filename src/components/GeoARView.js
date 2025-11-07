import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import 'leaflet/dist/leaflet.css';

// Imposta la lingua della pagina
document.documentElement.lang = 'it';

// Definizione delle icone personalizzate
const visitorIcon = L.icon({
  iconUrl: '/images/visitor-marker.png',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30],
});

const treeIcon = L.icon({
  iconUrl: '/images/tree-marker.png',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30],
});

const GeoARView = ({ currentLang }) => {
  const [userPosition, setUserPosition] = useState(null);
  const [trees, setTrees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Ottieni la posizione dell'utente
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserPosition(position);
          setLoading(false);
          console.log('User position:', position);
        },
        (err) => {
          console.error('Geolocation error:', err);
          setLoading(false);
        },
        { enableHighAccuracy: true }
      );
    } else {
      console.error('Geolocation non supportata');
      setLoading(false);
    }
  }, []);

  // Recupera i dati delle piante da Firestore
  useEffect(() => {
    const fetchTrees = async () => {
      try {
        const treesCollection = collection(db, 'alberi_parco');
        const snapshot = await getDocs(treesCollection);
        const treeData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTrees(treeData);
        console.log('Trees fetched:', treeData);
      } catch (error) {
        console.error('Errore nel caricamento degli alberi:', error);
      }
    };
    fetchTrees();
  }, []);

  if (loading || !userPosition) {
    return <div>Caricamento posizione...</div>;
  }

  return (
    <MapContainer
      center={[userPosition.lat, userPosition.lng]}
      zoom={15}
      style={{ height: '100vh', width: '100%' }}
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {/* Marker per la posizione dell'utente */}
      <Marker position={[userPosition.lat, userPosition.lng]} icon={visitorIcon}>
        <Popup>Sei qui</Popup>
      </Marker>
      {/* Marker per ciascuna pianta */}
      {trees.map(tree => (
        <Marker key={tree.id} position={[tree.latitudine, tree.longitudine]} icon={treeIcon}>
          <Popup>
            <strong>{tree[`nome_${currentLang}`] || tree.nome}</strong>
            <br />
            {tree[`descrizione_${currentLang}`] || tree.descrizione}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default GeoARView;
