import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import reportWebVitals from './reportWebVitals';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import FewShotObjectRecognizer from './components/FewShotObjectRecognizer';

document.documentElement.lang = 'it';

ReactDOM.render(
  <React.StrictMode>
    <FewShotObjectRecognizer />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
