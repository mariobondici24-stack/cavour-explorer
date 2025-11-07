// src/App.js
import './App.css';
import React, { useState, useEffect } from 'react';
import TicketLoginFirebase from './components/TicketLoginFirebase';
import MainApp from './MainApp';
import LoadingScreen from './components/LoadingScreen';

const App = () => {
  // 1) Stato per mostrare il loader mentre verifichiamo il token
  const [isLoading, setIsLoading] = useState(true);
  // 2) Stato che indica se l’utente ha un ticket valido
  const [accessGranted, setAccessGranted] = useState(false);

  // Al montaggio del componente controlliamo il token in localStorage
  useEffect(() => {
    const tokenString = localStorage.getItem('ticketToken');
    if (tokenString) {
      try {
        const token = JSON.parse(tokenString);
        const expiresAt = new Date(token.expiresAt);
        if (expiresAt > new Date()) {
          // Token valido → concediamo l’accesso
          setAccessGranted(true);
        }
      } catch (e) {
        // JSON malformato o mancante
        console.warn('Impossibile leggere token dal localStorage', e);
      }
    }
    // Fine verifica
    setIsLoading(false);
  }, []);

  // Finché stiamo verificando il token, mostriamo lo spinner a schermo pieno
  if (isLoading) {
    return <LoadingScreen />;
  }

  // Se abbiamo già accesso, montiamo la PWA vera e propria,
  // altrimenti mostriamo il form di login/scanner
  return accessGranted ? (
    <MainApp />
  ) : (
    <TicketLoginFirebase
      onLoginSuccess={() => {
        // Quando TicketLoginFirebase chiama onLoginSuccess,
        // impostiamo accessGranted e ricarichiamo App per montare MainApp
        setAccessGranted(true);
      }}
    />
  );
};

export default App;
