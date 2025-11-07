import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import reportWebVitals from './reportWebVitals';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Importa A-Frame direttamente dal pacchetto npm
import 'aframe';

// Importa il componente ARScene dalla sottocartella components
import ARScene from './components/ARScene';

console.log('CSS di Bootstrap è stato importato correttamente.');

document.documentElement.lang = 'it';


ReactDOM.render(
  <React.StrictMode>
    <ARScene />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
