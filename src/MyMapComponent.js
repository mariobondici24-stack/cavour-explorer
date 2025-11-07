import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Importa le immagini del marcatore e dell'ombra
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

// Crea un nuovo oggetto icona di Leaflet con i percorsi importati
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Assegna l'icona di default a tutti i marcatori
L.Marker.prototype.options.icon = DefaultIcon;

const MyMapComponent = () => {
  const position = [44.94980, 7.77327]; // [latitude, longitude]

  return (
    <MapContainer center={position} zoom={13} style={{ height: "400px", width: "100%" }}>
	
	
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Marker position={position}>
        <Popup>
          Castello di Santena <br /> sede del Memoriale Cavour.
        </Popup>
      </Marker>
    </MapContainer>
  );
}

export default MyMapComponent;
