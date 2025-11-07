import React, { useState, useEffect, Suspense } from 'react';
import axios from 'axios';
import './App.css';
import 'font-awesome/css/font-awesome.min.css';
import 'leaflet/dist/leaflet.css';
import InstallBanner from './InstallBanner';
import FooterMenu from './FooterMenu';
import ChatBot from './ChatBot';
import Playlist from './Playlist';
import QuotesCarousel from './QuotesCarousel';
import VideoFAQ from './VideoFAQ';
import { AudioProvider } from './AudioContext';
import AdvancedPlayer from './AdvancedPlayer';
import { getFromCollection } from './FirebaseConfig';
import VideoSVGHandler from "./VideoSVGHandler";

// Lazy load dei componenti interattivi
const MyMapParco = React.lazy(() => import('./components/MyMapParco'));
const QRScanner = React.lazy(() => import('./components/QRScanner'));

const App = () => {
  const [pages, setPages] = useState([]);
  const [menuData, setMenuData] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [categoryArticles, setCategoryArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [currentSlug, setCurrentSlug] = useState(null);
  // currentView: "page", "article", "map", "qrscanner", etc.
  const [currentView, setCurrentView] = useState('page');
  const [isChatVisible, setIsChatVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('it');
  const [categoryID, setCategoryID] = useState(6);
  // Stato per forzare il rimontaggio del QRScanner
  const [qrKey, setQrKey] = useState(0);

  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue = 'IL_TUO_NONCE';

  // Carica menu, pagine e homepage
  const fetchInitialData = async (lang = currentLang, updateView = true) => {
    try {
      const menuName = lang === 'en' ? 'menueng' : 'main';
      const menuResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
      );
      const pagesResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?lang=${lang}`
      );
      console.log('Menu e pagine caricati');
      setMenuData(menuResponse.data);
      setPages(pagesResponse.data);

      // Imposta la homepage in base alla lingua
      const homepageSlug = lang === 'en' ? 'cavour-park' : 'il-parco-cavour';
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

  // Switch lingua basato sull'ID: se c'è una pagina aperta, usiamo l'ID della pagina
  // e l'endpoint custom di traduzioni per ottenere l'ID tradotto
  const switchLanguage = async (lang) => {
  console.log("🔄 Switch language triggered, target lang:", lang);
  setCurrentLang(lang);
  setIsLoading(true);

  try {
    // Aggiorna il menu nella nuova lingua
    const menuName = lang === 'en' ? 'menueng' : 'main';
    const menuResponse = await axios.get(
      `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
    );
    setMenuData(menuResponse.data);

    // Se l'utente è già sulla mappa, non fare fetchInitialData (non reimpostare la homepage)
    if (currentView === 'map') {
      // Lascio che MyMapParco, che riceve currentLang, gestisca l'aggiornamento dei marker e dei popup
      // Puoi eventualmente forzare un re-render di MyMapParco, se necessario, cambiando una key o altro.
      console.log("Vista mappa attiva: aggiornamento solo della lingua.");
    } else if (selectedPage) {
      // Se una pagina è aperta (es. da QR o dal menu), usa la logica esistente per tradurla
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
      // Se non c'è una pagina aperta (ad es. l'utente era in homepage), carica la homepage nella lingua target
      await fetchInitialData(lang);
    }
  } catch (error) {
    console.error("🚨 Error during language switch:", error);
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
        console.log("Navigazione verso la home");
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
      console.log("Risposta dall'articolo selezionato:", response.data);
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

  const togglePlaylist = () => {
    setIsChatVisible(false);
    setCurrentView('playlist');
  };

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

  const toggleFAQ = () => {
    setIsChatVisible(false);
    setCurrentView('faq');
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

      {!isLoading && (
        <div className="container">
          <InstallBanner />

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

            {currentView === 'map' && isMapVisible && (
              <Suspense fallback={<div>Caricamento mappa...</div>}>
                <MyMapParco currentLang={currentLang} />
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
            {currentView === 'playlist' && <Playlist />}
            {currentView === 'quotes' && <QuotesCarousel currentLang={currentLang} />}

            {currentView === 'premio-cavour' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h1 dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }} />
                  <div dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }} />
                </div>
              </div>
            )}

            {currentView === 'faq' && <VideoFAQ />}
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
              onChatIconClick={toggleChat}
              onPlaylistIconClick={togglePlaylist}
              onQuotesIconClick={() => toggleQuotes(currentLang)}
              onPremioCavourIconClick={() => togglePremioCavour(currentLang)}
              onFAQIconClick={toggleFAQ}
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
