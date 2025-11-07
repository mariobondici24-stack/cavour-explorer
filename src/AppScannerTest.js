import React from 'react';
import QRScanner from './components/QRScanner'; // Percorso corretto al componente QRScanner

const AppScannerTest = () => {
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <QRScanner />
    </div>
  );
};

export default AppScannerTest;


