import React from 'react';
import ReactDOM from 'react-dom';
import StreetViewTest from './components/StreetViewTest';

import './index.css';
import reportWebVitals from './reportWebVitals';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

console.log('CSS di Bootstrap è stato importato correttamente.');

ReactDOM.render(
  <React.StrictMode>
    <StreetViewTest />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
