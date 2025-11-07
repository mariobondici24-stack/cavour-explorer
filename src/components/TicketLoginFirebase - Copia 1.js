import React, { useState } from 'react';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import TicketScanner from './TicketScanner';

const TicketLoginFirebase = ({ onLoginSuccess }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Salva il token nel localStorage
  const saveToken = (tokenData) => {
    localStorage.setItem('ticketToken', JSON.stringify(tokenData));
    console.log('Token salvato localStorage:', tokenData);
  };

  // Scrive sempre o aggiorna il biglietto
  const validateTicketCode = async (inputCode) => {
    console.log('Avvio validazione codice:', inputCode);
    try {
      const ticketRef = doc(db, 'biglietti', inputCode);
      const expirationDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      console.log('Scrivo su Firestore il documento:', ticketRef.path);
      await setDoc(
        ticketRef,
        {
          code: inputCode,
          status: 'used',
          usedAt: Timestamp.now(),
          expiration: Timestamp.fromDate(expirationDate)
        },
        { merge: true }
      );
      console.log('Scrittura avvenuta con successo');
      saveToken({ code: inputCode, expiresAt: expirationDate.toISOString() });
      return { valid: true };
    } catch (err) {
      console.error('Errore durante la scrittura del biglietto:', err);
      return { valid: false, message: err.message || 'Errore di sistema, riprova più tardi.' };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('Verifico codice...');
    setIsChecking(true);
    const { valid, message } = await validateTicketCode(code.trim());
    setIsChecking(false);
    setInfo('');
    if (valid) {
      console.log('Codice valido, login...');
      onLoginSuccess();
    } else {
      console.warn('Validazione fallita:', message);
      setError(message || 'Il codice non è valido.');
    }
  };

  const handleScanSuccess = async (scannedCode) => {
    console.log('Codice scannerizzato:', scannedCode);
    setError('');
    setInfo('Verifico codice...');
    setIsChecking(true);
    const { valid, message } = await validateTicketCode(scannedCode.trim());
    setIsChecking(false);
    setInfo('');
    if (valid) {
      console.log('Scanner: codice valido, login...');
      setIsScanning(false);
      onLoginSuccess();
    } else {
      console.warn('Scanner validazione fallita:', message);
      setError(message || 'Il codice non è valido.');
    }
  };

  const handleScanError = (err) => {
    console.error('Errore scanner:', err);
    setError('Impossibile accedere alla fotocamera.');
    setIsScanning(false);
  };

  const handleCancelScan = () => {
    console.log('Utente ha annullato la scansione');
    setError('');
    setInfo('');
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
              console.log('Apro scanner');
              setError('');
              setInfo('');
              setIsScanning(true);
            }}
            disabled={isChecking}
            style={styles.scanButton}
          >
            {isChecking ? 'Verifico…' : 'Scansiona QR/Barcode'}
          </button>
          {info && <p style={styles.info}>{info}</p>}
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
  info: { color: '#555', marginTop: '10px' },
  error: { color: 'red', marginTop: '10px' }
};

export default TicketLoginFirebase;
