import React, { useState } from 'react';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../FirebaseConfig';
import TicketScanner from './TicketScanner';

const TicketLoginFirebase = ({ onLoginSuccess }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setChecking] = useState(false);
  const [isScanning, setScanning] = useState(false);

  const saveToken = (data) => {
    localStorage.setItem('ticketToken', JSON.stringify(data));
  };

  /**
   * Se il codice esiste → errore, altrimenti crea e ritorna valid
   */
  const validateTicketCode = async (inputCode) => {
    try {
      const ticketRef = doc(db, 'biglietti', inputCode);
      const ticketSnap = await getDoc(ticketRef);
      if (ticketSnap.exists()) {
        return { valid: false, message: 'Codice già presente nel database.' };
      }
      // Crea nuovo biglietto
      const expDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await setDoc(ticketRef, {
        code: inputCode,
        status: 'used',
        usedAt: Timestamp.now(),
        expiration: Timestamp.fromDate(expDate)
      });
      saveToken({ code: inputCode, expiresAt: expDate.toISOString() });
      return { valid: true };
    } catch (err) {
      console.error('Errore validazione ticket:', err);
      return { valid: false, message: 'Errore di sistema, riprova più tardi.' };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setChecking(true);
    const trimmed = code.trim();
    const { valid, message } = await validateTicketCode(trimmed);
    setChecking(false);
    if (valid) {
      onLoginSuccess();
    } else {
      setError(message);
    }
  };

  const handleScanSuccess = async (scannedCode) => {
    setScanning(false);
    const trimmed = scannedCode.trim();
    const { valid, message } = await validateTicketCode(trimmed);
    if (valid) {
      onLoginSuccess();
    } else {
      setError(message);
    }
  };

  const handleScanError = () => {
    setError('Errore scanner');
    setScanning(false);
  };

  const handleCancelScan = () => {
    setScanning(false);
  };

  return (
    <div className="container vh-100 d-flex align-items-center justify-content-center">
      <div className="card shadow-sm" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="card-body">
          {/* Logo Fondazione Cavour */}
          <div className="text-center mb-4">
            <img
              src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png"
              alt="Fondazione Cavour"
              className="img-fluid"
              style={{ maxWidth: '100px', margin: '0 auto' }}
            />
          </div>

          {!isScanning ? (
            <>  
              <h5 className="card-title text-center mb-3">Inserisci o scansiona il codice</h5>
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Codice biglietto"
					autoFocus
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    disabled={isChecking}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={isChecking}>
                  {isChecking ? 'Verifico…' : 'Accedi'}
                </button>
              </form>
              <button
                className="btn btn-outline-secondary w-100 mt-3"
                disabled={isChecking}
                onClick={() => setScanning(true)}
              >
                <i className="bi bi-qr-code-scan me-2" />Scansiona QR/Barcode
              </button>
              {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
            </>
          ) : (
            <TicketScanner
              onScanSuccess={handleScanSuccess}
              onError={handleScanError}
              onCancel={handleCancelScan}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketLoginFirebase;