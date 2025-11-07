import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import 'font-awesome/css/font-awesome.min.css';
import 'leaflet/dist/leaflet.css';
import MyMapParco from './components/MyMapParco';
import QRScanner from './components/QRScanner';
import Playlist from './Playlist';
import VideoFAQ from './components/VideoFAQ';
import InstallBanner from './InstallBanner';
import FooterMenu from './FooterMenu';
import { AudioProvider } from './AudioContext';

const App = () => {
  const [selectedPage, setSelectedPage] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentLang, setCurrentLang] = useState('it');
  const [currentView, setCurrentView] = useState('page'); // Vista iniziale: pagina "il-parco-cavour"
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Carica la pagina "il-parco-cavour" oppure la sua traduzione in inglese ("cavour-park")
  const loadParcoPage = async (lang) => {
    // Se la lingua è inglese usa lo slug "cavour-park", altrimenti "il-parco-cavour"
    const slug = lang === 'en' ? 'cavour-park' : 'il-parco-cavour';
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${lang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentView('page');
      } else {
        console.error('Pagina non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento della pagina:', error);
      setCurrentView('not-found');
    }
  };

  // Carica la pagina "premio-cavour"
  const loadPremioCavourPage = async (lang) => {
    try {
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=premio-cavour&lang=${lang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentView('premio-cavour');
      } else {
        console.error('Pagina premio-cavour non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento della pagina premio-cavour:', error);
      setCurrentView('not-found');
    }
  };

  // Recupera le voci del menu dal custom endpoint di WordPress
  const fetchMenuItems = async (lang) => {
    try {
      const menuName = lang === 'en' ? 'menueng' : 'main';
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
      );
      if (response.data) {
        setMenuItems(response.data);
      } else {
        console.error('Nessuna voce di menu trovata.');
      }
    } catch (error) {
      console.error('Errore nel recupero delle voci del menu:', error);
    }
  };

  // Gestisce il click su una voce del menu a tendina
  const handleMenuItemClick = async (url) => {
    setSelectedPage(null);
    setIsLoading(true);
    try {
      if (url === '/' || url === `/${currentLang}/`) {
        await loadParcoPage(currentLang);
        setIsLoading(false);
        setIsMenuOpen(false);
        return;
      }
      const segments = url.split('/').filter(Boolean);
      const slug = segments[segments.length - 1];
      const response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentView('page');
      } else {
        console.error('Pagina non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento del contenuto:', error);
      setCurrentView('not-found');
    }
    setIsMenuOpen(false);
    setIsLoading(false);
  };

  // Cambio lingua: aggiorna la lingua, ricarica la pagina "il-parco-cavour" (o tradotta) e il menu
  const switchLanguage = (lang) => {
    setCurrentLang(lang);
    loadParcoPage(lang);
    fetchMenuItems(lang);
  };

  useEffect(() => {
    loadParcoPage(currentLang);
    fetchMenuItems(currentLang);
    setTimeout(() => setIsLoading(false), 2000);
  }, [currentLang]);

  return (
    <AudioProvider>
      {isLoading ? (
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
      ) : (
        <div className="container">
          <InstallBanner />
          <header className="header">
            <div className="logo-container">
              <a
                href="/"
                onClick={async (e) => {
                  e.preventDefault();
                  setIsLoading(true);
                  setCurrentView('page');
                  setSelectedPage(null);
                  await loadParcoPage(currentLang);
                  setIsLoading(false);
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
            <div
              className={`menu-icon ${isMenuOpen ? 'open' : ''}`}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <i className="fa fa-bars"></i>
            </div>
          </header>

          {/* Menu a tendina popolato con le voci del menu main di WordPress */}
          <nav className={`menu ${isMenuOpen ? 'open' : ''}`}>
            <ul>
              {menuItems && menuItems.length > 0 ? (
                menuItems.map((item) => (
                  <li key={item.ID}>
                    <a
                      href={item.url === '/' ? `/${currentLang}/` : item.url}
                      onClick={(e) => {
                        e.preventDefault();
                        handleMenuItemClick(item.url);
                      }}
                    >
                      {item.title}
                    </a>
                  </li>
                ))
              ) : (
                <li>
                  <a
                    href={`/${currentLang}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleMenuItemClick(`/${currentLang}/`);
                    }}
                  >
                    Home
                  </a>
                </li>
              )}
            </ul>
          </nav>

          {/* FooterMenu con le icone aggiornate */}
          <FooterMenu
            onMapIconClick={() => setCurrentView('map')}
            onQRScannerIconClick={() => setCurrentView('scanner')}
            onPremioCavourIconClick={() => loadPremioCavourPage(currentLang)}
            onPlaylistIconClick={() => setCurrentView('playlist')}
            onFAQIconClick={() => setCurrentView('faq')}
            isMenuOpen={isMenuOpen}
            toggleMenu={() => setIsMenuOpen(!isMenuOpen)}
          />

          <div className="main-content">
            {currentView === 'page' && selectedPage && (
              <div className="content-container">
                <h1
                  dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }}
                />
                <div
                  dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }}
                />
              </div>
            )}
            {currentView === 'map' && <MyMapParco />}
            {currentView === 'scanner' && <QRScanner />}
            {currentView === 'playlist' && <Playlist />}
            {currentView === 'faq' && <VideoFAQ />}
            {currentView === 'premio-cavour' && selectedPage && (
              <div className="content-container">
                <h1
                  dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }}
                />
                <div
                  dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </AudioProvider>
  );
};

export default App;
