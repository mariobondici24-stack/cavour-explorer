// src/components/StreetViewTest.jsx
import React, { useEffect, useRef } from "react";
import { db } from "../FirebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import pinSvg from "./my-botanical-pin.svg";

// Calcola distanza in metri tra due coordinate (Haversine)
function haversineDistance(a, b) {
  const R = 6371e3;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Calcola bearing (gradi) tra due punti geo
function computeBearing(a, b) {
  const toRad = x => (x * Math.PI) / 180;
  const toDeg = x => (x * 180) / Math.PI;
  const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
  const Δλ = toRad(b.lng - a.lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) -
            Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export default function StreetViewTest() {
  const panoRef = useRef(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      console.error("Geolocalizzazione non supportata");
      return;
    }

    let orientationHandler;
    let watchId;
    let pano;

    navigator.geolocation.getCurrentPosition(
      pos => {
        const userLatLng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const sv = new window.google.maps.StreetViewService();
        sv.getPanorama(
          { location: userLatLng, radius: 100 },
          (data, status) => {
            const panoId = status === window.google.maps.StreetViewStatus.OK
              ? data.location.pano
              : null;
            initializePanorama(panoId, userLatLng);
          }
        );
      },
      err => console.error("Geolocation error:", err),
      { enableHighAccuracy: true }
    );

    function initializePanorama(panoId, position) {
      const options = panoId ? { pano: panoId } : { position };
      pano = new window.google.maps.StreetViewPanorama(panoRef.current, {
        ...options,
        pov: { heading: 0, pitch: 0 },
        disableDefaultUI: true,
        clickToGo: false,
        linksControl: false,
        showRoadLabels: false
      });

      // Carica POI botanici e crea marker
      getDocs(collection(db, "alberi_parco"))
        .then(snap => {
          console.log("Firestore docs count:", snap.docs.length);
          const markers = [];
          snap.docs.forEach(doc => {
            const data = doc.data();
            const lat = parseFloat(data.latitudine || data.lat);
            const lng = parseFloat(data.longitudine || data.lng);
            if (isNaN(lat) || isNaN(lng)) return;
            const marker = new window.google.maps.Marker({
              position: { lat, lng },
              map: pano,
              icon: { url: pinSvg, scaledSize: new window.google.maps.Size(48, 48) },
              title: data.nome_it || data.nome || ""
            });
            marker.addListener("click", () => {
              const content = `
                <div style="max-width:200px">
                  <h4>${data.nome_it || data.nome}</h4>
                  <p>${data.descrizione_it || data.descrizione}</p>
                </div>`;
              new window.google.maps.InfoWindow({ content }).open(pano, marker);
            });
            markers.push(marker);
          });

          // Ruota verso il marker più vicino
          if (markers.length) {
            let closest = markers[0];
            let minD = haversineDistance(position, closest.getPosition().toJSON());
            markers.forEach(m => {
              const p = m.getPosition().toJSON();
              const d = haversineDistance(position, p);
              if (d < minD) { minD = d; closest = m; }
            });
            const bearing = computeBearing(position, closest.getPosition().toJSON());
            pano.setPov({ heading: bearing, pitch: 0 });
          }
        })
        .catch(e => console.error("Errore caricamento POI:", e));

      // watchPosition con soglia minima
      let lastPos = position;
      watchId = navigator.geolocation.watchPosition(
        p => {
          const newPos = { lat: p.coords.latitude, lng: p.coords.longitude };
          if (haversineDistance(lastPos, newPos) < 5) return;
          pano.setPosition(newPos);
          lastPos = newPos;
        },
        err => {
          console.warn(`watchPosition error (${err.code}): ${err.message}`);
          if (err.code === err.PERMISSION_DENIED || err.code === err.POSITION_UNAVAILABLE) {
            navigator.geolocation.clearWatch(watchId);
          }
        },
        { enableHighAccuracy: true }
      );

      // Device orientation
      orientationHandler = e => {
        let heading = typeof e.webkitCompassHeading === "number"
          ? e.webkitCompassHeading
          : ((e.alpha ?? 0) + 180) % 360;
        pano.setPov({ heading, pitch: 0 });
      };
      window.addEventListener("deviceorientation", orientationHandler);
    }

    return () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      if (orientationHandler) window.removeEventListener("deviceorientation", orientationHandler);
    };
  }, []);

  return <div ref={panoRef} style={{ width: "100%", height: "100vh" }} />;
}
