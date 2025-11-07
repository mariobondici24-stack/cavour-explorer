import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import { BrowserRouter } from 'react-router-dom'; // Importa BrowserRouter
import AppScannerTest from './AppScannerTest'; // Importa AppScannerTest invece di AppTest

ReactDOM.render(
  <React.StrictMode>
    <BrowserRouter>
      <AppScannerTest />
    </BrowserRouter>
  </React.StrictMode>,
  document.getElementById('root')
);

