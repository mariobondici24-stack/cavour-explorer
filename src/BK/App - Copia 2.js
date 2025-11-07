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
  const [currentView, setCurrentView] = useState('page'); // Homepage come "page"
  const [isChatVisible, setIsChatVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('it');
  const [categoryID, setCategoryID] = useState(6);
  // Stato per forzare il rimontaggio del QRScanner
  const [qrKey, setQrKey] = useState(0);

  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue = 'IL_TUO_NONCE';

  // Funzione per caricare menu, pagine e homepage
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

      // Determina lo slug della homepage in base alla lingua
      const homepageSlug = lang === 'en' ? 'cavour-park' : 'il-parco-cavour';
      const homepageResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${homepageSlug}&lang=${lang}`
      );
      if (homepageResponse.data.length > 0) {
        setSelectedPage(homepageResponse.data[0]);
        setCurrentSlug(homepageResponse.data[0].slug);
        if (updateView) {
          setCurrentView('page');
        }
      } else {
        console.error('Homepage non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento dei dati iniziali:', error);
      setCurrentView('not-found');
    }
  };

  // Funzione per caricare gli articoli di una categoria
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

  // Cambio lingua
  const switchLanguage = async (lang) => {
    console.log("🔄 Switch language triggered, target lang:", lang);
    setCurrentLang(lang);
    setIsLoading(true);

    try {
      await fetchInitialData(lang);

      let pageSlug;
      switch (currentView) {
        case 'premio-cavour':
          pageSlug = lang === 'en' ? 'cavour-contest' : 'premio-cavour';
          console.log(`Caricamento della pagina ${pageSlug} nella lingua: ${lang}`);
          const premioResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${pageSlug}&lang=${lang}`
          );
          if (premioResponse.data.length > 0) {
            setSelectedPage(premioResponse.data[0]);
            setTimeout(() => setCurrentView('page'), 100);
          } else {
            console.error('Pagina non trovata.');
            setSelectedPage(null);
            setCurrentView('not-found');
          }
          break;
        case 'quotes':
          pageSlug = lang === 'en' ? 'quotes' : 'citazioni';
          console.log(`Caricamento della pagina ${pageSlug} nella lingua: ${lang}`);
          const quotesResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${pageSlug}&lang=${lang}`
          );
          if (quotesResponse.data.length > 0) {
            setSelectedPage(quotesResponse.data[0]);
            setTimeout(() => setCurrentView('quotes'), 50);
          } else {
            console.error('Pagina delle citazioni non trovata.');
            setSelectedPage(null);
            setCurrentView('not-found');
          }
          break;
        case 'category':
          const categorySlug = lang === 'en' ? 'news-en' : 'novita';
          console.log("Caricamento categoria con slug:", categorySlug);
          await loadCategoryArticles(lang, categorySlug);
          break;
        case 'article':
        case 'page':
          if (selectedPage) {
            const translationResponse = await axios.get(
              `https://francescor65.sg-host.com/wp-json/custom/v1/translations/${selectedPage.id}`
            );
            const translatedPageId = translationResponse.data?.[lang];
            if (translatedPageId) {
              const translatedPageResponse = await axios.get(
                `https://francescor65.sg-host.com/wp-json/wp/v2/${
                  selectedPage.type === 'page' ? 'pages' : 'posts'
                }/${translatedPageId}?lang=${lang}`
              );
              if (translatedPageResponse && translatedPageResponse.data) {
                setSelectedPage(translatedPageResponse.data);
                setTimeout(
                  () => setCurrentView(selectedPage.type === 'page' ? 'page' : 'article'),
                  100
                );
              } else {
                console.error('Traduzione non trovata.');
                setSelectedPage(null);
                setCurrentView('not-found');
              }
            } else {
              console.error('Traduzione non trovata.');
              setSelectedPage(null);
              setCurrentView('not-found');
            }
          }
          break;
        default:
          await fetchInitialData(lang);
          break;
      }
    } catch (error) {
      console.error("🚨 Error during language switch:", error);
      setCurrentView('not-found');
    }
    setIsLoading(false);
  };

  // Funzioni dedicate per mappa e QR scanner
  const toggleMap = () => {
    setIsMapVisible(true);
    setCurrentView('map');
  };

  // Modifica per forzare il rimontaggio del QRScanner incrementando la chiave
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
                <MyMapParco />
              </Suspense>
            )}

            {currentView === 'qrscanner' && (
              <Suspense fallback={<div>Caricamento QR Scanner...</div>}>
                <QRScanner key={qrKey} />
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
