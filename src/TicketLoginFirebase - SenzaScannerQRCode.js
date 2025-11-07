import React, { useState } from 'react';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from './FirebaseConfig';

const TicketLoginFirebase = ({ onLoginSuccess }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  // Funzione per validare il codice usando Firestore
  const validateTicketCode = async (inputCode) => {
    try {
      const codesCollection = collection(db, "biglietti");
      const q = query(codesCollection, where("code", "==", inputCode));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // Il codice non esiste
        return false;
      }

      let validDoc = null;
      const now = new Date();

      // Scorriamo tutti i documenti trovati (di solito dovrebbe essercene uno solo)
      for (const docSnap of querySnapshot.docs) {
        const data = docSnap.data();
        const docRef = doc(db, "biglietti", docSnap.id);
        const expiration = data.expiration.toDate();

        // Se il codice è già scaduto ma lo stato è ancora "unused", lo aggiorniamo a "expired"
        if (expiration <= now && data.status === "unused") {
          await updateDoc(docRef, { status: "expired" });
        }
        // Se il codice non è scaduto e lo stato è "unused", allora è valido
        else if (expiration > now && data.status === "unused") {
          validDoc = { id: docSnap.id, ...data };
          // Marchiamo il codice come "used" per renderlo a uso singolo
          await updateDoc(docRef, { status: "used" });
          break; // Presumiamo che ci sia un solo documento valido
        }
      }

      if (validDoc) {
        // Crea un token locale con scadenza a 24 ore
        const token = {
          code: inputCode,
          expiresAt: new Date(new Date().getTime() + 24 * 60 * 60 * 1000).toISOString(),
          docId: validDoc.id
        };
        localStorage.setItem('ticketToken', JSON.stringify(token));
        return true;
      }

      return false;
    } catch (error) {
      console.error("Errore nella validazione del codice:", error);
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsChecking(true);
    const isValid = await validateTicketCode(code);
    setIsChecking(false);
    if (isValid) {
      setError('');
      onLoginSuccess(); // Notifica al componente padre che l'accesso è concesso
    } else {
      setError('Il codice non è valido, scaduto o già usato.');
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Inserisci il codice del biglietto</h2>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          placeholder="Codice biglietto"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={styles.input}
          disabled={isChecking}
        />
        <button type="submit" style={styles.button} disabled={isChecking}>
          {isChecking ? "Verifica..." : "Accedi"}
        </button>
      </form>
      {error && <p style={styles.error}>{error}</p>}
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
  title: {
    marginBottom: '20px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  input: {
    padding: '10px',
    fontSize: '16px'
  },
  button: {
    padding: '10px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  error: {
    color: 'red',
    marginTop: '10px'
  }
};

export default TicketLoginFirebase;
