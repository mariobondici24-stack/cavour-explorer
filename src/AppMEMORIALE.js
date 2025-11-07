import React, { useState, useEffect, Suspense } from 'react';
import ReactDOM from 'react-dom'
import axios from 'axios';
import './App.css';
import 'font-awesome/css/font-awesome.min.css';
import 'leaflet/dist/leaflet.css';
import InstallBanner from './InstallBanner';
import FooterMenu from './FooterMenuMemoriale';
import ChatBot from './ChatBot';
//import Playlist from './Playlist';
import QuotesCarousel from './QuotesCarousel';
import VideoFAQ from './VideoFAQ';
import { AudioProvider } from './AudioContext';
import AdvancedPlayer from './AdvancedPlayer';
import { getFromCollection } from './FirebaseConfig';
import VideoSVGHandler from "./VideoSVGHandler";
import TicketLoginFirebase from './components/TicketLoginFirebase'; // Componente di login

import BussolaBotanicaPage from './components/BussolaBotanicaPage';

import PlantScanner from './components/PlantScanner';
import {
  FaCamera,
  FaCompass,
  FaUniversity
} from 'react-icons/fa'; 



// Lazy load dei componenti interattivi
const MyMapLuoghi = React.lazy(() => import('./components/MyMapLuoghi'));
const QRScanner = React.lazy(() => import('./components/QRScanner'));

const App = () => {
  // Stato di accesso (ticket validato)
  const [accessGranted, setAccessGranted] = useState(false);

  const [pages, setPages] = useState([]);
  const [menuData, setMenuData] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [categoryArticles, setCategoryArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [currentSlug, setCurrentSlug] = useState(null);
  // currentView: "page", "article", "map", "qrscanner", ecc.
  const [currentView, setCurrentView] = useState('page');
  
  const [scannerOpen, setScannerOpen] = useState(false);
  const [plantData,   setPlantData]   = useState(null);
  const [errorMsg,    setErrorMsg]    = useState(null);
  
  // handler per la Bussola Botanica
  const toggleBussola = () => {
  setIsMenuOpen(false);
  setIsChatVisible(false);
   setCurrentView('bussola');
  };
  
  
  const [isChatVisible, setIsChatVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('it');
  const [categoryID, setCategoryID] = useState(6);
  // Stato per forzare il rimontaggio del QRScanner
  const [qrKey, setQrKey] = useState(0);
  
  // ← Qui sotto aggiungi i tuoi due stati
  
  const [externalUrl, setExternalUrl] = useState(null);
  
  
  const anthemSlugs = {
  it: 'storia-dell-inno-nazionale-italiano',
  en: 'history-of-the-italian-national-anthem'
};


  const tombSlugs = {
  it: 'la-tomba',
  en: 'the-tomb'
};


const faqSlugs = {
  it: 'faq-video',     // <-- metti lo slug IT reale
  en: 'video-faq'      // <-- metti lo slug EN reale
};





// App.js
// mappa  lingua  →  ID WP
/*const anthemPageIDs = {
  it: 1243, // sostituisci con l’ID reale della pagina IT
  en: 1241  // sostituisci con l’ID reale della pagina EN
};*/

  
  
  
  // mappa degli slug per le pagine esterne, per lingua
  const externalPageSlugs = {
    bussolaBotanica: {
      it: 'bussola-botanica',
      en: 'botanical-compass',
    },
  };
  
  const scanLabel = currentLang === 'en'
  ? 'Scan and identify'
  : 'Scatta e riconosci';
  
  const modalTitle = currentLang === 'en'
  ? 'Botanical Compass'
  : 'Bussola Botanica';
  
  
  const modalDescription = currentLang === 'en'
  ? (
    <>
      Use your device’s camera <br/>to take a photo
      <br/>and identify the plants<br/>
      of Cavour Park
    </>
  )
  : (
    <>
      Usa la fotocamera del tuo dispositivo per scattare una foto<br/>
      e riconoscere le piante<br/>
      del Parco Cavour
    </>
  );
  
  // etichette per risultati
const labelName         = currentLang === 'en' ? 'Name'           : 'Nome';
const labelProbability = currentLang === 'en' ? 'Probability'    : 'Probabilità';
const labelCommonNames = currentLang === 'en' ? 'Common names'   : 'Nomi comuni';

  
  
  // ← Fine aggiunte stati
  
  
  
  
  // ← Inizio righe da aggiungere
// Handler per mostrare il componente AR degli occhiali
const toggleFaceGlasses = () => {
  // chiude menu/chat aperti
  setIsMenuOpen(false);
  setIsChatVisible(false);
  // passa alla vista 'faceglasses'
  setCurrentView('faceglasses');
};
// ← Fine righe da aggiungere





const openExternalLink = (url) => {
  // chiude menu/chat aperti (se necessario)
  setIsMenuOpen(false);
  setIsChatVisible(false);
  // imposta l’URL e passa alla view “external”
  setExternalUrl(url);
  setCurrentView('external');
};

// ← Inizio: handler di chiusura overlay + redirect home
const handleClose = () => {
  if (window.XR8) window.XR8.stop();   // ferma XR8 se in esecuzione
  window.location.href = '/';           // torna alla home della PWA
};
// → Fine


  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue = 'IL_TUO_NONCE';

  // Al montaggio, controlla se esiste un token valido in localStorage
  useEffect(() => {
    const tokenString = localStorage.getItem('ticketToken');
    if (tokenString) {
      try {
        const token = JSON.parse(tokenString);
        const now = new Date();
        if (new Date(token.expiresAt) > now) {
          setAccessGranted(true);
        } else {
          localStorage.removeItem('ticketToken');
          setAccessGranted(false);
        }
      } catch (error) {
        console.error('Errore nella lettura del token:', error);
        setAccessGranted(false);
      }
    }
  }, []);

  // Effettua il controllo periodico del token ogni minuto
  useEffect(() => {
    const checkTokenValidity = () => {
      const tokenString = localStorage.getItem('ticketToken');
      if (tokenString) {
        try {
          const token = JSON.parse(tokenString);
          const now = new Date();
          if (new Date(token.expiresAt) <= now) {
            // Token scaduto: rimuovilo e revoca l'accesso
            localStorage.removeItem('ticketToken');
            setAccessGranted(false);
            console.log("Token scaduto, accesso revocato");
          }
        } catch (error) {
          console.error("Errore nel controllo del token:", error);
          setAccessGranted(false);
        }
      } else {
        setAccessGranted(false);
      }
    };

    const intervalId = setInterval(checkTokenValidity, 60000); // ogni 60 secondi
    return () => clearInterval(intervalId);
  }, []);

  // Funzione per caricare menu, pagine e homepage
  const fetchInitialData = async (lang = currentLang, updateView = true) => {
    try {
      const menuName = lang === 'en' ? 'museum-menu' : 'menu-memoriale';
      const menuResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
      );
      const pagesResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?lang=${lang}&per_page=100`
      );
      console.log('Menu e pagine caricati');
      setMenuData(menuResponse.data);
      setPages(pagesResponse.data);

      // Imposta la homepage in base alla lingua
      const homepageSlug = lang === 'en' ? 'cavour-museum' : 'il-memoriale-cavour';
	  
	  // se sono sulla homepage (slug corrente = homepageSlug), ricarico da zero
    /*if (currentSlug === homepageSlug) {
    await fetchInitialData(lang);
    setIsLoading(false);
    return;
 }*/
	  
	  
	  
      const homepageResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${homepageSlug}&lang=${lang}`
      );
      if (homepageResponse.data.length > 0) {
        setSelectedPage(homepageResponse.data[0]);
        setCurrentSlug(homepageResponse.data[0].slug);
        if (updateView) setCurrentView('page');
      } else {
        console.error('Homepage non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento dei dati iniziali:', error);
      setCurrentView('not-found');
    }
  };

  // Carica gli articoli per una categoria
  const loadCategoryArticles = async (lang, categorySlug) => {
    try {
      const categoryResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/categories?slug=${categorySlug}`
      );
      if (categoryResponse.data.length > 0) {
        const categoryId = categoryResponse.data[0].id;
        console.log("Categoria trovata, ID:", categoryId);
        const articlesResponse = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=${categoryId}&_embed&lang=${lang}`
        );
        if (articlesResponse.data.length > 0) {
          setCategoryArticles(
            articlesResponse.data.map((article) => ({
              ...article,
              imageUrl: article._embedded?.['wp:featuredmedia']
                ? article._embedded['wp:featuredmedia'][0].source_url
                : 'placeholder-image.png',
            }))
          );
          console.log("Articoli della categoria caricati");
          setCurrentView('category');
        } else {
          console.error('Nessun articolo trovato per la categoria.');
          setCurrentView('not-found');
        }
      } else {
        console.error('Categoria non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento degli articoli della categoria:', error);
      setCurrentView('not-found');
    }
  };

  // Gestisce la pagina caricata tramite QR code
  const handleQRCodePage = async (slug) => {
    setIsLoading(true);
    try {
      // Prova prima come pagina
      let response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentSlug(response.data[0].slug);
        setCurrentView('page');
      } else {
        // Se non è una pagina, prova come post
        response = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/posts?slug=${slug}&lang=${currentLang}`
        );
        if (response.data.length > 0) {
          setSelectedPage(response.data[0]);
          setCurrentSlug(response.data[0].slug);
          setCurrentView('article');
        } else {
          console.error('Pagina o articolo non trovato per QR code.');
          setCurrentView('not-found');
        }
      }
    } catch (error) {
      console.error('Errore durante il caricamento della pagina QR:', error);
      setCurrentView('not-found');
    }
    setIsLoading(false);
  };
  
  
  const handlePlantResult = suggestion => {
  setErrorMsg(null);
  setPlantData(suggestion);
};

   const handlePlantError = err => {
  setErrorMsg(err.message);
  setPlantData(null);
};

  // Switch lingua basato sull'ID e endpoint custom di traduzione
  const switchLanguage = async (lang) => {
    console.log("Switch language triggered, target lang:", lang);
    setCurrentLang(lang);
    setIsLoading(true);
	
	
	
	
	

    try {
      // Aggiorna il menu nella nuova lingua
      const menuName = lang === 'en' ? 'museum-menu' : 'menu-memoriale'; 
      const menuResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
      );
      setMenuData(menuResponse.data);
	  
	  
	  // Se siamo già sulla vista “bussola”, non cambiare view ma ricarica il contenuto
if (currentView === 'bussola') {
  setIsLoading(false);
  return;
}

      // Se l'utente è già sulla mappa, non forziamo il caricamento della homepage
      if (currentView === 'map') {
        console.log("Vista mappa attiva: aggiornamento solo della lingua.");
      } else if (selectedPage) {
        // Se una pagina è aperta (da QR o dal menu), usiamo l'endpoint custom per tradurla
        const translationResponse = await axios.get(
          `https://francescor65.sg-host.com/wp-json/custom/v1/translations/${selectedPage.id}`
        );
        const translatedID = translationResponse.data?.[lang];
        if (translatedID) {
          const endpoint =
            selectedPage.type && selectedPage.type.toLowerCase() === 'post'
              ? 'posts'
              : 'pages';
          const translatedPageResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/${endpoint}/${translatedID}?lang=${lang}`
          );
          if (translatedPageResponse.data) {
            setSelectedPage(translatedPageResponse.data);
            setCurrentSlug(translatedPageResponse.data.slug);
            setCurrentView(endpoint === 'posts' ? 'article' : 'page');
          } else {
            console.error('Traduzione non trovata per ID:', translatedID);
          }
        } else {
          console.error('Traduzione non trovata per la pagina corrente. Mantengo la pagina attuale.');
        }
      } else {
        // Se non c'è una pagina aperta (ad es. homepage), carica la homepage nella nuova lingua
        await fetchInitialData(lang);
      }
    } catch (error) {
      console.error("Error during language switch:", error);
      setCurrentView('not-found');
    }
    setIsLoading(false);
  };

  // Funzioni per mappa, QR scanner, menu, ecc.
  const toggleMap = () => {
    setIsMapVisible(true);
    setCurrentView('map');
  };

  const toggleQRScanner = () => {
    setQrKey(prevKey => prevKey + 1);
    setCurrentView('qrscanner');
  };

  const handleMenuItemClick = async (url) => {
    setSelectedPage(null);
    setCurrentSlug(null);
    setIsMapVisible(false);
    setIsLoading(true);
    try {
      console.log(`Menu item clicked: ${url}`);
      if (url === '/it/' || url === '/en/' || url === `/${currentLang}/`) {
        await fetchInitialData(currentLang);
        setIsLoading(false);
        setIsMenuOpen(false);
        return;
      }
      const segments = url.split('/').filter(Boolean);
      const slug = segments.pop();
      if (segments.includes('category')) {
        const categoryResponse = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/categories?slug=${slug}`
        );
        if (categoryResponse.data.length > 0) {
          const categoryId = categoryResponse.data[0].id;
          const articlesResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=${categoryId}&_embed&lang=${currentLang}`
          );
          if (articlesResponse.data.length > 0) {
            setCategoryArticles(
              articlesResponse.data.map((article) => ({
                ...article,
                imageUrl: article._embedded?.['wp:featuredmedia']
                  ? article._embedded['wp:featuredmedia'][0].source_url
                  : 'placeholder-image.png',
              }))
            );
            setCurrentView('category');
          } else {
            console.error('Nessun articolo trovato per la categoria.');
            setCurrentView('not-found');
          }
        } else {
          console.error('Categoria non trovata.');
          setCurrentView('not-found');
        }
      } else {
        let response = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`
        );
        if (response.data.length > 0) {
          setSelectedPage(response.data[0]);
          setCurrentSlug(response.data[0].slug);
          setCurrentView('page');
        } else {
          response = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/posts?slug=${slug}&lang=${currentLang}`
          );
          if (response.data.length > 0) {
            setSelectedPage(response.data[0]);
            setCurrentSlug(response.data[0].slug);
            setCurrentView('article');
          } else {
            console.error('Pagina o articolo non trovato.');
            setCurrentView('not-found');
          }
        }
      }
    } catch (error) {
      console.error('Errore nel caricamento del contenuto:', error);
      setCurrentView('not-found');
    }
    setIsMenuOpen(false);
    setIsLoading(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleReadMoreClick = async (articleId) => {
    console.log("Articolo selezionato, ID:", articleId);
    setIsLoading(true);
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/posts/${articleId}?_embed&lang=${currentLang}`
      );
      setSelectedPage(response.data);
      setCurrentSlug(response.data.slug);
      setCurrentView('article');
    } catch (error) {
      console.error('Errore nel caricamento dell\'articolo:', error);
    }
    setIsLoading(false);
  };

  const toggleChat = () => {
    setIsChatVisible(true);
    setCurrentView('chat');
  };

  
  
 const togglePlaylist = async () => {
  const target = `/${currentLang}/${anthemSlugs[currentLang]}`;
  console.log('togglePlaylist → navigating to:', target);
  setIsMenuOpen(false);
  setIsChatVisible(false);
  await handleMenuItemClick(target);
};


const toggleTomb = async () => {
  const target = `/${currentLang}/${tombSlugs[currentLang]}`;
  console.log('toggleTomb → navigating to:', target);
  setIsMenuOpen(false);
  setIsChatVisible(false);
  await handleMenuItemClick(target);
};


  /*const togglePlaylist = async () => {
   setIsMenuOpen(false);
   setIsChatVisible(false);
   // esegue esattamente lo stesso flusso di un click di menu
   await handleMenuItemClick(`/${currentLang}/${anthemSlugs[currentLang]}`);
 };*/


  

  const toggleQuotes = async (lang = currentLang) => {
    setIsChatVisible(false);
    setIsLoading(true);
    setCurrentView('quotes');
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${lang === 'en' ? 'quotes' : 'citazioni'}&lang=${lang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
      } else {
        console.error('Pagina non trovata.');
        setSelectedPage(null);
      }
    } catch (error) {
      console.error('Errore nel caricamento del contenuto:', error);
      setSelectedPage(null);
    }
    setIsLoading(false);
  };

  const togglePremioCavour = async (lang = currentLang) => {
    setIsChatVisible(false);
    setIsLoading(true);
    setCurrentView('premio-cavour');
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=premio-cavour&lang=${lang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
      } else {
        console.error('Pagina non trovata.');
        setSelectedPage(null);
      }
    } catch (error) {
      console.error('Errore nel caricamento del contenuto:', error);
      setSelectedPage(null);
    }
    setIsLoading(false);
  };

  const toggleFAQ = async () => {
  const target = `/${currentLang}/${faqSlugs[currentLang]}`;
  console.log('toggleFAQ → navigating to:', target);
  setIsMenuOpen(false);
  setIsChatVisible(false);
  await handleMenuItemClick(target);   // usa la stessa pipeline di caricamento WP
};


  useEffect(() => {
    fetchInitialData();
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleAudioPlay = (event) => {
      const audios = document.querySelectorAll('audio');
      audios.forEach((audio) => {
        if (audio !== event.target) {
          audio.pause();
        }
      });
    };
    document.addEventListener('play', handleAudioPlay, true);
    return () => {
      document.removeEventListener('play', handleAudioPlay, true);
    };
  }, []);

  useEffect(() => {
    const loadCronologiaData = async () => {
      const cronologiaData = await getFromCollection();
      console.log('Dati cronologia recuperati:', cronologiaData);
    };
    loadCronologiaData();
  }, []);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  return (
  
    <AudioProvider>
      {isLoading && (
        <div className="loading-screen">
          <img
            src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png"
            alt="Logo"
            className="loading-logo"
          />
          <h1 className="loading-text">
            Cavour <span className="app-title-explorer">explorer</span>
          </h1>
        </div>
      )}

      {/* Se l'accesso non è concesso, mostra il form di login */}
      {!isLoading && !accessGranted && (
        <TicketLoginFirebase onLoginSuccess={() => setAccessGranted(true)} />
      )}

      {/* Una volta che l'accesso è concesso, mostra il resto della PWA */}
      {!isLoading && accessGranted && (
        <div className="container">
          <InstallBanner />
		  
		  {scannerOpen && ReactDOM.createPortal(
      <div
 className="scanner-modal-overlay"
 onClick={() => {
   setScannerOpen(false);
     setPlantData(null);
    setErrorMsg(null);
  }}
 >
    <div className="scanner-modal-content" onClick={e => e.stopPropagation()}>
	
      <button
   className="scanner-close-btn"
  onClick={() => {
     setScannerOpen(false);
     setPlantData(null);
     setErrorMsg(null);
   }}
 >✕</button>
      
	  
      <h2 className="modal-title">{modalTitle}</h2>
	  
	  
	   
	  
	  
	  {errorMsg ? (
  <>
    <p>Errore: {errorMsg}</p>
    <button className="btn-retry" onClick={() => setErrorMsg(null)}>
      Riprova
    </button>
  </>
) : plantData ? (
  <>
   <p><strong>{labelName}:</strong> {plantData.plant_name}</p>
<p><strong>{labelProbability}:</strong> {(plantData.probability*100).toFixed(1)}%</p>
{plantData.plant_details?.common_names?.length > 0 && (
  <p>
    <strong>{labelCommonNames}:</strong>{' '}
    {plantData.plant_details.common_names.join(', ')}
  </p>
)}


    {plantData.wiki_description?.value && (
      <p>{plantData.wiki_description.value}</p>
    )}
    {plantData.similar_images?.[0]?.url && (
      <img
        src={plantData.similar_images[0].url}
        alt="Pianta simile"
        style={{ width:'100%', borderRadius:8, marginTop:10 }}
      />
    )}
  </>
  
  
  
) : (

<> 
<p className="modal-description">
  {modalDescription}
</p>

   <PlantScanner
   apiKey="GAAkj23WdMpVXBCLgD6rzjNRolnpOcYdNHMqu5l5UBePPDnjSQ"
    scanLabel={currentLang === 'en'
     ? 'Scan and identify'
    : 'Scatta e riconosci'}
   loadingLabel={currentLang === 'en'
      ? 'Analyzing…'
      : 'Analisi in corso…'}
	  lang={currentLang}
    onResult={handlePlantResult}
    onError={handlePlantError}
  />
  
  </>
  
)}


	  
	  
	  
	  
	  
	  
	  
	  
    </div>
  </div>,
  document.body
)}

		   
		  

{currentView === 'external' && externalUrl && ReactDOM.createPortal(
  <div
    id="xr-overlay"
    style={{
      position:   'fixed',
      top:        0,
      left:       0,
      width:      '100vw',
      height:     '100vh',
      zIndex:     9999,
      background: '#000',        // opzionale, finché non parte la camera
      display:    'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <iframe
      src={externalUrl}
      title="Contenuto AR"
      style={{
        width:  '100%',
        height: '100%',
        border: 'none',
      }}
      allow="camera; microphone; accelerometer; gyroscope; fullscreen; xr-spatial-tracking"
      allowFullScreen
    />
    {/* facoltativo: un pulsante “Chiudi” */}
    <button
      onClick={handleClose}
      style={{
        position:   'absolute',
        top:        16,
        right:      16,
        zIndex:     10000,
        background: 'rgba(255,255,255,0.8)',
        border:     'none',
        borderRadius: 4,
        padding:      '8px 12px',
        cursor:       'pointer',
      }}
    >✕</button>
  </div>,
  document.body
)}

		  
		  

          {/* HEADER */}
          <header className="header">
            <div className="logo-container">
              <a
                href="/"
                onClick={async (e) => {
                  e.preventDefault();
                  setIsLoading(true);
                  setSelectedPage(null);
                  await fetchInitialData(currentLang);
                  setIsLoading(false);
                  window.history.replaceState(null, '', `/${currentLang}/`);
                }}
              >
                <img
                  src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png"
                  alt="Logo"
                  className="logo"
                />
              </a>
            </div>
            <div className="title-container">
              <h1 className="app-title">
                Cavour<span className="app-title-explorer">explorer</span>
              </h1>
            </div>
            <div className="language-selector">
              <button onClick={() => switchLanguage('it')}>IT</button>
              <button onClick={() => switchLanguage('en')}>EN</button>
            </div>
            <div className={`menu-icon ${isMenuOpen ? 'open' : ''}`} onClick={toggleMenu}>
              <i className="fa fa-bars"></i>
            </div>
          </header>
		  
		 

          {/* MENU LATERALE */}
          <nav className={`menu ${isMenuOpen ? 'open' : ''}`}>
            <ul>
              {menuData.map((menuItem) => (
                <li key={menuItem.ID}>
                  <a
                    href={menuItem.url === '/' ? `/${currentLang}/` : menuItem.url}
                    onClick={(e) => {
                      e.preventDefault();
                      handleMenuItemClick(menuItem.url);
                    }}
                  >
                    {menuItem.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* CONTENUTO PRINCIPALE */}
          <div className="main-content" style={{ paddingBottom: '60px' }}>
            <VideoSVGHandler />

            {currentView === 'category' && (
              <div className="category-articles">
                <h2>{currentLang === 'en' ? 'News' : 'Notizie'}</h2>
                {categoryArticles.map((article) => {
                  const articleDate = new Date(article.date);
                  const formattedDate = new Intl.DateTimeFormat(
                    currentLang === 'en' ? 'en-US' : 'it-IT',
                    { dateStyle: 'full' }
                  ).format(articleDate);
                  return (
                    <div
                      key={article.id}
                      className="article"
                      onClick={() => handleReadMoreClick(article.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <h4 dangerouslySetInnerHTML={{ __html: article.title.rendered }}></h4>
                      <p className="article-date">{formattedDate}</p>
                      <button
                        onClick={() => handleReadMoreClick(article.id)}
                        className="btn btn-primary btn-lg"
                      >
                        {currentLang === 'en' ? 'Read More' : 'Leggi di più'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
			
			
			{currentView === 'bussola' && (
              <BussolaBotanicaPage
               slug={externalPageSlugs.bussolaBotanica[currentLang]}
               lang={currentLang}
               onBack={() => setCurrentView('page')}
             />
            )}

            {currentView === 'map' && isMapVisible && (
              <Suspense fallback={<div>Caricamento mappa...</div>}>
			  <div style={{ position: 'relative' }}>
                <MyMapLuoghi currentLang={currentLang} />
				
				 
              </div>
				
				
              </Suspense>
            )}

            {currentView === 'qrscanner' && (
              <Suspense fallback={<div>Caricamento QR Scanner...</div>}>
                <QRScanner key={qrKey} onQRCodeScanned={handleQRCodePage} />
              </Suspense>
            )}

            {currentView === 'page' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h1 dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }} />
                  <div dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }} />
                </div>
              </div>
            )}
			
			
            {currentView === 'article' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h3 dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }} />
                  {selectedPage.date && (
                    <p className="article-date">
                      {new Intl.DateTimeFormat(currentLang === 'en' ? 'en-US' : 'it-IT', {
                        dateStyle: 'long',
                      }).format(new Date(selectedPage.date))}
                    </p>
                  )}
                  <div dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }} />
                </div>
              </div>
            )}

            {currentView === 'chat' && <ChatBot endpoint={apiEndpoint} nonce={nonceValue} />}
            
            {currentView === 'quotes' && <QuotesCarousel currentLang={currentLang} />}

            {currentView === 'premio-cavour' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h1 dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }} />
                  <div dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }} />
                </div>
              </div>
            )}

            
			
			
         
			
			
			
          </div>

          {/* FOOTER FISSO */}
          <div
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              width: '100%',
              height: '60px',
              backgroundColor: '#eee',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'space-around',
              alignItems: 'center',
            }}
          >
            <FooterMenu
			  currentLang={currentLang}
			  onPlaylistIconClick={togglePlaylist}
			  onTombIconClick={toggleTomb}
              onChatIconClick={toggleChat}
              onQuotesIconClick={() => toggleQuotes(currentLang)}
              /*onPremioCavourIconClick={() => togglePremioCavour(currentLang)}*/
			  /*onPremioCavourIconClick={toggleFaceGlasses}*/
			  /*onPremioCavourIconClick={() => openExternalLink('https://mariobondici.8thwall.app/memoriale-cavour/')}*/
			  
			  onARIconClick={() =>
              window.open(
              'https://mariobondici.8thwall.app/memoriale-cavour/',
              '_blank',
              'noopener,noreferrer'
               )
}
			  onScanIconClick={() => setScannerOpen(true)}
			  
			  
              onFAQIconClick={toggleFAQ}
			  onCompassIconClick={toggleBussola}
              onMapIconClick={toggleMap}
              onQRIconClick={toggleQRScanner}
              isMenuOpen={isMenuOpen}
              toggleMenu={toggleMenu}
            />
          </div>
        </div>
      )}
    </AudioProvider>
  );
};

export default App;
