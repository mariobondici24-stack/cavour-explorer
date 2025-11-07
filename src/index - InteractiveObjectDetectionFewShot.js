import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import reportWebVitals from './reportWebVitals';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Importa il componente InteractiveObjectDetectionFewShot dalla cartella components
import InteractiveObjectDetectionFewShot from './components/InteractiveObjectDetectionFewShot';

console.log('CSS di Bootstrap è stato importato correttamente.');

document.documentElement.lang = 'it';

ReactDOM.render(
  <React.StrictMode>
    <InteractiveObjectDetectionFewShot />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
