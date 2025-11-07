import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
// Importa il file di test invece della tua app principale
import AppTest from './AppTest';

ReactDOM.render(
  <React.StrictMode>
    <AppTest />
  </React.StrictMode>,
  document.getElementById('root')
);
