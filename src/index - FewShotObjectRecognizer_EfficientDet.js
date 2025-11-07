import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import reportWebVitals from './reportWebVitals';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './customStyles.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import FewShotObjectRecognizer_EfficientDet from './components/FewShotObjectRecognizer_EfficientDet';

document.documentElement.lang = 'it';

ReactDOM.render(
  <React.StrictMode>
    <FewShotObjectRecognizer_EfficientDet />
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
