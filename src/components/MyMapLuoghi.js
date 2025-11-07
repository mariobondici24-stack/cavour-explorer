import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import axios from 'axios';
import { collection, getDocs } from 'firebase/firestore';
import ModalLuogo from './ModalLuogo';
import { db } from '../FirebaseConfig';

const MyMapLuoghi = ({ currentLang }) => {
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [placeDetails, setPlaceDetails] = useState(null);
  const [showInfoBlock, setShowInfoBlock] = useState(true);
  const mapRef = useRef(null);

  // Testi di intestazione per lingua
  const titles = {
    it: 'Itinerari cavouriani',
    en: 'Cavourian itineraries'
  };
  const descriptions = {
    it: 'Circuito internazionale di luoghi, dimore e musei che costituiscono la realizzazione di un percorso tematico nominato Itinerari Cavouriani.',
    en: 'International circuit of places, residences and museums that constitute the realization of a thematic route named Cavourian itineraries.'
  };

  // Icone per tipo di luogo
  const dimoraIcon = L.icon({
    iconUrl: '/images/dimora-marker.png',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  });

  const museoIcon = L.icon({
    iconUrl: '/images/museo-marker.png',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  });

  const luoghiIcon = L.icon({
    iconUrl: '/images/luoghi-marker.png',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  });

  // Fetch dei luoghi
  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        const snap = await getDocs(collection(db, 'luoghi'));
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPlaces(data);
      } catch (err) {
        console.error('Errore nel fetch dei luoghi:', err);
      }
    };
    fetchPlaces();
  }, []);

  // Inizializzazione mappa
  useEffect(() => {
    if (mapRef.current) return;
    mapRef.current = L.map('map-luoghi', { center: [46.2, 7.0], zoom: 6 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapRef.current);
  }, []);

  // Aggiunta marker e fit bounds
  useEffect(() => {
    if (!mapRef.current || places.length === 0) return;

    // rimuove marker precedenti
    mapRef.current.eachLayer(layer => {
      if (layer instanceof L.Marker && !layer._url) {
        mapRef.current.removeLayer(layer);
      }
    });

    const coords = [];

    places.forEach(place => {
      let { lat, lng, type } = place;
      lat = parseFloat(lat);
      lng = parseFloat(lng);

      const name = place[`nome_${currentLang}`] || place.nome;
      const slug = place[`slug_${currentLang}`] || place.slug;

      let icon;
      switch (type) {
        case 'museo':
          icon = museoIcon;
          break;
        case 'luogo':
        case 'luoghi':
          icon = luoghiIcon;
          break;
        default:
          icon = dimoraIcon;
      }

      // creazione marker
      const marker = L.marker([lat, lng], { icon }).addTo(mapRef.current);
      coords.push([lat, lng]);

      // popup con template literal pulito
      const buttonLabel = currentLang === 'en' ? 'More info' : 'Approfondisci';
      marker.bindPopup(
        `
        <strong>${name}</strong><br/>
        <button class="btn-info" data-slug="${slug}">
          ${buttonLabel}
        </button>
        `
      );

      marker.on('popupopen', e => {
        setTimeout(() => {
          const btn = e.popup._contentNode.querySelector('.btn-info');
          btn?.addEventListener('click', () => openPlaceDetails(slug));
        }, 100);
      });
    });

    if (coords.length > 1) {
      mapRef.current.fitBounds(L.latLngBounds(coords), { padding: [50, 50] });
    } else {
      mapRef.current.setView([46.2, 7.0], 6);
    }
  }, [places, currentLang]);

  // apertura dettagli
  const openPlaceDetails = async slug => {
    setSelectedPlace(null);
    try {
      const { data } = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&_embed`);
      if (data.length) {
        setPlaceDetails(data[0]);
        setSelectedPlace({ nome: data[0].title.rendered });
      }
    } catch (err) {
      console.error('Errore fetch dettagli pagina:', err);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {showInfoBlock && (
        <div
          style={{
            position: 'absolute',
            top: '15px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 500,
            padding: '16px',
            background: 'rgba(255,255,255,0.8)',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            maxWidth: '360px'
          }}
        >
          <button
            onClick={() => setShowInfoBlock(false)}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}
            aria-label="Chiudi"
          >
            ×
          </button>
          <h1 style={{ textAlign: 'left', margin: 0 }}>{titles[currentLang]}</h1>
          <p style={{ textAlign: 'left', marginTop: '8px' }}>{descriptions[currentLang]}</p>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginTop: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
              <img src="/images/dimora-marker.png" width="16" height="16" alt="Dimore" />
              <span style={{ marginLeft: '8px' }}>{currentLang === 'en' ? 'Residences' : 'Dimore'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
              <img src="/images/museo-marker.png" width="16" height="16" alt="Musei" />
              <span style={{ marginLeft: '8px' }}>{currentLang === 'en' ? 'Museums' : 'Musei'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img src="/images/luoghi-marker.png" width="16" height="16" alt="Luoghi" />
              <span style={{ marginLeft: '8px' }}>{currentLang === 'en' ? 'Places' : 'Luoghi'}</span>
            </div>
          </div>
        </div>
      )}

      <div id="map-luoghi" style={{ width: '100%', height: '80vh' }} />

      {selectedPlace && (
        <ModalLuogo place={selectedPlace} details={placeDetails} onClose={() => setSelectedPlace(null)} />
      )}
    </div>
  );
};

export default MyMapLuoghi;
