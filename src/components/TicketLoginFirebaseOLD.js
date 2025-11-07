// src/components/TicketLoginFirebase.js
import React, { useState } from 'react';
import { doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import TicketScanner from './TicketScanner';
import LoadingScreen from './LoadingScreen';

/**
 * Componente di login tramite scansione QR/Barcode.
 * Props:
 *  - onLoginSuccess(): callback chiamato quando il ticket è creato/validato con successo.
 */
const TicketLoginFirebase = ({ onLoginSuccess }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');

  // Chiamato da TicketScanner quando legge un codice
  const handleScanSuccess = async (scannedCode) => {
    setError('');
    setIsChecking(true);
    try {
      const result = await validateTicketCode(scannedCode);
      setIsChecking(false);
      if (result.valid) {
        // Genera un token con scadenza un'ora
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);
        localStorage.setItem(
          'ticketToken',
          JSON.stringify({ code: scannedCode, expiresAt: expiresAt.toISOString() })
        );
        onLoginSuccess();
      } else {
        setError(result.message || 'Codice non valido.');
      }
    } catch (e) {
      console.error('Errore durante verifica codice:', e);
      setError('Errore di sistema, riprova più tardi.');
      setIsChecking(false);
    }
  };

  // Validazione del codice in Firestore
  const validateTicketCode = async (code) => {
    const ticketRef = doc(db, 'biglietti', code);
    const snap = await getDoc(ticketRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data.status === 'unused') {
        // Se esiste e unused, passiamo a used
        await updateDoc(ticketRef, {
          status: 'used',
          usedAt: Timestamp.now(),
        });
        return { valid: true };
      } else {
        return { valid: false, message: 'Biglietto già utilizzato.' };
      }
    } else {
      // Se non esiste, creiamo con status used
      await setDoc(ticketRef, {
        code,
        status: 'used',
        createdAt: Timestamp.now(),
      });
      return { valid: true };
    }
  };

  // UI
  if (isChecking) {
    return <LoadingScreen />;
  }

  return (
    <div className="login-container" style={{ textAlign: 'center', padding: '2rem' }}>
      {!isScanning && (
        <>
          <h2>Accedi con il tuo biglietto</h2>
          {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
          <button
            onClick={() => {
              setError('');
              setIsScanning(true);
            }}
            style={{ padding: '1rem 2rem', fontSize: '1rem', cursor: 'pointer' }}
          >
            Scansiona QR/Barcode
          </button>
        </>
      )}

      {isScanning && (
        <TicketScanner
          onScanSuccess={handleScanSuccess}
          onError={(e) => {
            console.error('Scanner error:', e);
            setError('Impossibile accedere alla fotocamera.');
          }}
          onCancel={() => setIsScanning(false)}
        />
      )}
    </div>
  );
};

export default TicketLoginFirebase;
