import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import ModalAlbero from './ModalAlbero';

// Icone personalizzate
const castleIcon = L.icon({
  iconUrl: "/images/castle-marker.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

const visitorIcon = L.icon({
  iconUrl: "/images/visitor-marker.png",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30],
});

const treeIcon = L.icon({
  iconUrl: "/images/tree-marker.png",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30],
});

const MyMapParco = ({ currentLang }) => {
  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [trees, setTrees] = useState([]);
  const [selectedTree, setSelectedTree] = useState(null);
  const [treeDetails, setTreeDetails] = useState(null);
  const [userPosition, setUserPosition] = useState(null);

  useEffect(() => {
    if (!mapRef.current) {
      const map = L.map('map-container', { zoom: 15 });
      
      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      });

      tileLayer.on('load', () => {
        setIsLoading(false);
      });
      tileLayer.addTo(map);

      map.locate({ setView: true, maxZoom: 15 });
      
      map.on('locationfound', (e) => {
        setUserPosition(e.latlng);
        map.setView(e.latlng, 15);
        updateUserMarker(e.latlng);
        setTimeout(() => {
          map.invalidateSize();
        }, 300);
      });

      map.on('locationerror', onLocationError);

      L.marker([44.94966489416002, 7.773272699380522], { icon: castleIcon })
        .addTo(map)
        .bindPopup('<b>Castello di Cavour</b><br>Parco storico di Cavour.');

      mapRef.current = map;
    }

    const fetchTrees = async () => {
      try {
        const treesCollection = collection(db, "alberi_parco");
        const querySnapshot = await getDocs(treesCollection);
        const treeData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
        setTrees(treeData);
      } catch (error) {
        console.error("Errore nel caricamento degli alberi da Firestore:", error);
      }
    };

    fetchTrees();

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(updateUserPosition, onLocationError, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 3000,
      });
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  useEffect(() => {
    if (trees.length > 0 && mapRef.current) {
      trees.forEach(tree => {
        // Preleva i campi localizzati in base a currentLang
        const treeName = tree[`nome_${currentLang}`] || tree.nome;
        const treeDesc = tree[`descrizione_${currentLang}`] || tree.descrizione;
        const treeSlug = tree[`slug_${currentLang}`] || tree.slug;

        const marker = L.marker([tree.latitudine, tree.longitudine], { icon: treeIcon })
          .addTo(mapRef.current);

        marker.bindPopup(`
          <b>${treeName}</b><br>
          ${treeDesc}<br>
          <button type="button" class="scopri-di-piu" data-tree-slug="${treeSlug}">
            🌱 ${currentLang === 'en' ? 'Read More' : 'Scopri di più'}
          </button>
        `);
        marker.on("popupopen", (e) => {
          setTimeout(() => {
            const popupElement = e.popup._contentNode;
            if (popupElement) {
              const button = popupElement.querySelector(".scopri-di-piu");
              if (button) {
                button.addEventListener("click", (event) => {
                  event.preventDefault();
                  const slug = button.getAttribute("data-tree-slug");
                  openTreeDetails(slug);
                });
              }
            }
          }, 100);
        });
      });

      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
          mapRef.current.eachLayer((layer) => {
            if (layer instanceof L.Marker && layer.redraw) {
              layer.redraw();
            }
          });
        }
      }, 500);
    }
  }, [trees, currentLang]);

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
        console.error("Nessuna pagina trovata con lo slug:", treeSlug);
      }
    } catch (error) {
      console.error("Errore nel recupero dei dettagli della pagina:", error);
    }
  };

  const updateUserMarker = (latlng, accuracy = 10) => {
    if (!userMarkerRef.current) {
      userMarkerRef.current = L.marker(latlng, { icon: visitorIcon })
        .addTo(mapRef.current)
        .bindPopup(`Sei qui. Precisione: ${Math.round(accuracy)} metri.`);
    } else {
      userMarkerRef.current.setLatLng(latlng);
    }
  };

  const updateUserPosition = (position) => {
    const { latitude, longitude, accuracy } = position.coords;
    const newLatLng = [latitude, longitude];
    setUserPosition(newLatLng);
    updateUserMarker(newLatLng, accuracy);
  };

  const onLocationError = (error) => {
    console.error("Errore nella geolocalizzazione:", error.message);
  };

  return (
    <div style={{ position: 'relative' }}>
      <div id="map-container" style={{ width: '100%', height: '100vh' }}></div>
      {isLoading && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0,
          width: '100%', height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.8)',
          zIndex: 1000,
        }}>
          <div>Loading map...</div>
        </div>
      )}
      {selectedTree && (
        <ModalAlbero
          tree={selectedTree}
          details={treeDetails}
          onClose={() => setSelectedTree(null)}
        />
      )}
    </div>
  );
};

export default MyMapParco;
