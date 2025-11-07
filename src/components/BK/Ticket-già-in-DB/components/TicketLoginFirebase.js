// src/components/TicketLoginFirebase.js
import React, { useState } from 'react';
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  Timestamp
} from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import TicketScanner from './TicketScanner';

const TicketLoginFirebase = ({ onLoginSuccess }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Funzione per validare o creare il biglietto
  const validateTicketCode = async (inputCode) => {
    try {
      const codesCollection = collection(db, 'biglietti');
      const q = query(codesCollection, where('code', '==', inputCode));
      const querySnapshot = await getDocs(q);
      const now = new Date();

      // Se non esiste, creiamo un nuovo documento con ID uguale al codice
      if (querySnapshot.empty) {
        const newDocRef = doc(db, 'biglietti', inputCode);
        await setDoc(newDocRef, {
          code: inputCode,
          status: 'used',
          createdAt: Timestamp.now(),
          usedAt: Timestamp.now()
        });
        // Salviamo token sul client
        localStorage.setItem(
          'ticketToken',
          JSON.stringify({
            code: inputCode,
            docId: newDocRef.id,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          })
        );
        return { valid: true };
      }

      // Se esiste, cerchiamo uno unused non scaduto
      for (const docSnap of querySnapshot.docs) {
        const data = docSnap.data();
        if ((!data.expiration || data.expiration.toDate() > now) && data.status === 'unused') {
          const docRef = doc(db, 'biglietti', docSnap.id);
          await updateDoc(docRef, {
            status: 'used',
            usedAt: Timestamp.now()
          });
          localStorage.setItem(
            'ticketToken',
            JSON.stringify({
              code: inputCode,
              docId: docSnap.id,
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            })
          );
          return { valid: true };
        }
      }

      return { valid: false, message: 'Biglietto già usato o scaduto.' };
    } catch (err) {
      console.error('Errore durante la validazione del biglietto:', err);
      return { valid: false, message: 'Errore di sistema, riprova più tardi.' };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsChecking(true);
    const { valid, message } = await validateTicketCode(code.trim());
    setIsChecking(false);
    if (valid) {
      onLoginSuccess();
    } else {
      setError(message || 'Il codice non è valido.');
    }
  };

  const handleScanSuccess = async (scannedCode) => {
    setError('');
    setIsChecking(true);
    const { valid, message } = await validateTicketCode(scannedCode);
    setIsChecking(false);
    if (valid) {
      setIsScanning(false);
      onLoginSuccess();
    } else {
      setError(message || 'Il codice non è valido.');
    }
  };

  const handleScanError = (err) => {
    console.error('Errore scanner:', err);
    setError('Impossibile accedere alla fotocamera.');
    setIsScanning(false);
  };

  const handleCancelScan = () => {
    setError('');
    setIsScanning(false);
  };

  return (
    <div style={styles.container}>
      {isScanning ? (
        <TicketScanner
          onScanSuccess={handleScanSuccess}
          onError={handleScanError}
          onCancel={handleCancelScan}
        />
      ) : (
        <>
          <h2 style={styles.title}>Inserisci o Scansiona il codice del biglietto</h2>
          <form onSubmit={handleSubmit} style={styles.form}>
            <input
              type="text"
              placeholder="Codice biglietto"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={styles.input}
              disabled={isChecking}
              required
            />
            <button type="submit" style={styles.button} disabled={isChecking}>
              {isChecking ? 'Verifico…' : 'Accedi'}
            </button>
          </form>
          <button
            onClick={() => {
              setError('');
              setIsScanning(true);
            }}
            disabled={isChecking}
            style={styles.scanButton}
          >
            {isChecking ? 'Verifico…' : 'Scansiona QR/Barcode'}
          </button>
          {error && <p style={styles.error}>{error}</p>}
        </>
      )}
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '400px',
    margin: '50px auto',
    padding: '20px',
    textAlign: 'center',
    border: '1px solid #ccc',
    borderRadius: '8px',
    backgroundColor: '#f9f9f9'
  },
  title: { marginBottom: '20px' },
  form: { display: 'flex', flexDirection: 'column', gap: '10px' },
  input: { padding: '10px', fontSize: '16px' },
  button: { padding: '10px', fontSize: '16px', cursor: 'pointer' },
  scanButton: {
    marginTop: '10px',
    padding: '10px',
    fontSize: '16px',
    cursor: 'pointer',
    backgroundColor: '#444',
    color: '#fff',
    border: 'none',
    borderRadius: '4px'
  },
  error: { color: 'red', marginTop: '10px' }
};

export default TicketLoginFirebase;
