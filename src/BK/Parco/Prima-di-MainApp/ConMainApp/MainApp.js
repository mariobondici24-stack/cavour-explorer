// src/MainApp.js
import React, { useState, useEffect, Suspense } from 'react';
import ReactDOM from 'react-dom';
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
import LoadingScreen from './components/LoadingScreen';
import TicketLoginFirebase from './components/TicketLoginFirebase';
import { AudioProvider } from './AudioContext';
import AdvancedPlayer from './AdvancedPlayer';
import { getFromCollection } from './FirebaseConfig';
import VideoSVGHandler from './VideoSVGHandler';
import BussolaBotanicaPage from './components/BussolaBotanicaPage';

// lazy‐load map only
const MyMapParco = React.lazy(() => import('./components/MyMapParco'));

const MainApp = () => {
  const [menuData, setMenuData]         = useState([]);
  const [isMenuOpen, setIsMenuOpen]     = useState(false);
  const [isLoading, setIsLoading]       = useState(true);
  const [selectedPage, setSelectedPage] = useState(null);
  const [currentLang, setCurrentLang]   = useState('it');
  const [currentView, setCurrentView]   = useState('page');
  const [externalUrl, setExternalUrl]   = useState(null);
  const [isMapVisible, setIsMapVisible] = useState(false);

  const externalPageSlugs = {
    bussolaBotanica: { it: 'bussola-botanica', en: 'botanical-compass' }
  };
  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue  = 'IL_TUO_NONCE';

  // 1) Carica menu e homepage
  const fetchInitialData = async (lang = currentLang) => {
    setIsLoading(true);
    try {
      const menuName = lang === 'en' ? 'menueng' : 'main';
      const [{data: menu}, {data: pages}] = await Promise.all([
        axios.get(`https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`),
        axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?lang=${lang}`)
      ]);
      setMenuData(menu);

      const homeSlug = lang === 'en' ? 'cavour-park' : 'il-parco-cavour';
      const { data: homeData } = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${homeSlug}&lang=${lang}`
      );
      const homePage = homeData[0] || pages[0];
      setSelectedPage(homePage);
      setCurrentView('page');
    } catch (err) {
      console.error('fetchInitialData error', err);
      setCurrentView('not-found');
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => { fetchInitialData(); }, []);

  // 2) Vai a home (logo o menu)
  const goHome = () => {
    setIsMenuOpen(false);
    fetchInitialData(currentLang);
  };

  // 3) Cambio lingua
  const switchLanguage = async lang => {
    setCurrentLang(lang);
    await fetchInitialData(lang);
  };

  // 4) Click su voce di menu
  const handleMenuItemClick = async url => {
    setIsMenuOpen(false);
    setIsLoading(true);
    const slug = url.split('/').filter(Boolean).pop();
    try {
      const { data } = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`
      );
      if (data.length) {
        setSelectedPage(data[0]);
        setCurrentView('page');
      } else {
        setCurrentView('not-found');
      }
    } catch (err) {
      console.error('handleMenuItemClick error', err);
      setCurrentView('not-found');
    } finally {
      setIsLoading(false);
    }
  };

  // 5) AR esterno
  const openExternal = url => {
    setIsMenuOpen(false);
    setExternalUrl(url);
    setCurrentView('external');
  };
  const closeExternal = () => {
    if (window.XR8) window.XR8.stop();
    window.location.reload();
  };

  // 6) Footer handlers
  const toggleChat      = () => setCurrentView('chat');
  const togglePlaylist  = () => setCurrentView('playlist');
  const toggleQuotes    = () => setCurrentView('quotes');
  const toggleMap       = () => { setIsMapVisible(true); setCurrentView('map'); };
  const toggleScanner   = () => setCurrentView('qrscanner');
  const toggleFAQ       = () => setCurrentView('faq');
  const toggleBussola   = () => setCurrentView('bussola');

  // 7) Pausa audio
  useEffect(() => {
    const onPlay = e => document.querySelectorAll('audio').forEach(a => { if (a!==e.target) a.pause(); });
    document.addEventListener('play', onPlay, true);
    return () => document.removeEventListener('play', onPlay, true);
  }, []);

  // 8) Cronologia
  useEffect(() => { getFromCollection().then(d => console.log('Cronologia:', d)); }, []);

  if (isLoading) return <LoadingScreen />;

  return (
    <AudioProvider>
      <div className="container">

        <InstallBanner />

        {/* HEADER */}
        <header className="d-flex justify-content-between align-items-center p-3 border-bottom">
          <div className="d-flex align-items-center">
            <img
              src="logo512.png"
              alt="Logo"
              style={{ height: 60, marginRight: '1rem', cursor: 'pointer' }}
              onClick={goHome}
            />
            <h3 className="mb-0" style={{ fontSize: '1.5rem' }}>
              <span style={{ color: '#B71C1C' }}>Cavour</span>{' '}
              <span style={{ color: '#333' }}>Explorer</span>
            </h3>
          </div>
          <div className="d-flex flex-column align-items-end">
            <div className="btn-group mb-2">
              <button
                className={`btn btn-sm ${currentLang==='it'?'btn-primary':'btn-outline-primary'}`}
                onClick={() => switchLanguage('it')}
              >IT</button>
              <button
                className={`btn btn-sm ${currentLang==='en'?'btn-primary':'btn-outline-primary'}`}
                onClick={() => switchLanguage('en')}
              >ENG</button>
            </div>
            <button className="btn btn-light" onClick={() => setIsMenuOpen(o=>!o)}>
              <i className="fa fa-bars fa-2x"></i>
            </button>
          </div>
        </header>

        {/* SIDE MENU */}
        {isMenuOpen && (
          <nav className="position-fixed top-0 start-0 vh-100 bg-light pt-5 w-75">
            <ul className="list-unstyled">
              <li className="px-3 py-2 border-bottom">
                <a href="#" onClick={e => { e.preventDefault(); goHome(); }}>
                  Home
                </a>
              </li>
              {menuData.map(item => (
                <li key={item.ID} className="px-3 py-2 border-bottom">
                  <a href={item.url} onClick={e => { e.preventDefault(); handleMenuItemClick(item.url); }}>
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* MAIN CONTENT */}
        <main className="main-content" style={{ paddingBottom: '60px' }}>
          <VideoSVGHandler />

          {/* External AR */}
          {currentView==='external' && externalUrl && ReactDOM.createPortal(
            <div className="position-fixed top-0 start-0 w-100 h-100 bg-white">
              <iframe
                src={externalUrl}
                title="AR content"
                className="w-100 h-100 border-0"
                allow="camera;microphone;fullscreen;xr-spatial-tracking"
              />
              <button className="btn-close position-absolute top-3 end-3" onClick={closeExternal} />
            </div>,
            document.body
          )}

          {/* PAGE */}
          {currentView==='page' && selectedPage && (
            <div className="content-container">
              <h1 dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }} />
              <div className="mt-3" dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }} />
            </div>
          )}

          {/* BUSSOLA BOTANICA */}
          {currentView==='bussola' && (
            <BussolaBotanicaPage
              slug={externalPageSlugs.bussolaBotanica[currentLang]}
              lang={currentLang}
              onBack={goHome}
            />
          )}

          {/* MAP */}
          {currentView==='map' && isMapVisible && (
            <Suspense fallback={<div>Loading map…</div>}>
              <MyMapParco currentLang={currentLang} />
            </Suspense>
          )}

          {/* QR SCANNER -> TicketLoginFirebase */}
          {currentView==='qrscanner' && (
            <TicketLoginFirebase
              onLoginSuccess={() => {
                goHome();
              }}
            />
          )}

          {/* CHAT, PLAYLIST, QUOTES, PREMIO, FAQ */}
          {currentView==='chat'     && <ChatBot     endpoint={apiEndpoint} nonce={nonceValue} />}
          {currentView==='playlist' && <Playlist />}
          {currentView==='quotes'   && <QuotesCarousel currentLang={currentLang} />}
          {currentView==='premio-cavour' && <AdvancedPlayer />}
          {currentView==='faq'      && <VideoFAQ />}
        </main>

        {/* FOOTER MENU */}
        <FooterMenu
          onChatIconClick={toggleChat}
          onPlaylistIconClick={togglePlaylist}
          onQuotesIconClick={toggleQuotes}
          onCompassIconClick={toggleBussola}
          onMapIconClick={toggleMap}
          onQRIconClick={toggleScanner}
          onFAQIconClick={toggleFAQ}
          onARIconClick={() =>
            openExternal('https://mariobondici.8thwall.app/memoriale-cavour/')
          }
          isMenuOpen={isMenuOpen}
          toggleMenu={() => setIsMenuOpen(o => !o)}
        />
      </div>
    </AudioProvider>
  );
};

export default MainApp;
