import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import reportWebVitals from './reportWebVitals';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Importa il componente ARHybridView dalla sottocartella components
import ARHybridView from './components/ARHybridView';

console.log('CSS di Bootstrap è stato importato correttamente.');

document.documentElement.lang = 'it';

ReactDOM.render(
  <React.StrictMode>
    <ARHybridView currentLang="it" />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
