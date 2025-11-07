// FirebaseConfig.js
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import axios from 'axios';

// Configurazione Firebase per la tua app web
const firebaseConfig = {
  apiKey: "AIzaSyCyYfHgJ5V1j1-EkEaU7tVPiCyPh_xfw",
  authDomain: "cloudb-37bb2.firebaseapp.com",
  projectId: "cloudb-37bb2",
  storageBucket: "cloudb-37bb2.appspot.com",
  messagingSenderId: "291613674572",
  appId: "1:291613674572:web:32faeb2ccb0928ac44b8e9"
};

// Inizializza Firebase e Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Funzione per popolare la raccolta 'cronologia_cavour' con i dati della pagina 'cronologia'
const populateFirestoreWithCronologia = async () => {
  try {
    // Recupera il contenuto della pagina cronologia da WordPress
    const response = await axios.get(
      `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=cronologia`
    );

    if (response.data.length > 0) {
      const cronologiaContent = response.data[0].content.rendered;

      // Parso il contenuto HTML e lo strutturo in Firestore
      const parser = new DOMParser();
      const doc = parser.parseFromString(cronologiaContent, 'text/html');
      const events = Array.from(doc.querySelectorAll('li')).map((li) => {
        const text = li.innerText;
        const year = li.getAttribute('data-anno');
        return { event: text, year: year };
      });

      // Aggiungo ogni evento come un documento separato nella raccolta 'cronologia_cavour'
      for (const { event, year } of events) {
        // Verifica se l'evento esiste già nella raccolta
        const q = query(collection(db, 'cronologia_cavour'), where('event', '==', event));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          // Se l'evento non esiste, lo aggiungo
          try {
            await addDoc(collection(db, 'cronologia_cavour'), { event, year });
          } catch (e) {
            console.error("Errore durante l'aggiunta del documento: ", e);
          }
        }
      }

      console.log('Dati della cronologia caricati con successo su Firestore.');
    } else {
      console.error('Pagina cronologia non trovata.');
    }
  } catch (error) {
    console.error('Errore durante il caricamento dei dati della cronologia:', error);
  }
};

// Funzione per ottenere i dati dalla raccolta 'cronologia_cavour'
const getFromCollection = async () => {
  const querySnapshot = await getDocs(collection(db, 'cronologia_cavour'));
  let data = [];
  querySnapshot.forEach((doc) => {
    data.push({ id: doc.id, ...doc.data() });
  });
  return data;
};

// Popola Firestore automaticamente, solo se sono presenti nuovi dati
populateFirestoreWithCronologia();

// Esportiamo Firestore e le funzioni necessarie
export { db, getFromCollection };
