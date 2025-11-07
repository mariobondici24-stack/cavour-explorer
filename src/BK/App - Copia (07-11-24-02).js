import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import 'font-awesome/css/font-awesome.min.css';
import 'leaflet/dist/leaflet.css';
import MyMapComponent from './MyMapComponent';
import InstallBanner from './InstallBanner';
import FooterMenu from './FooterMenu';
import ChatBot from './ChatBot';
import Playlist from './Playlist';
import QuotesCarousel from './QuotesCarousel';
import VideoFAQ from './VideoFAQ';
import { AudioProvider } from './AudioContext';

const App = () => {
  const [pages, setPages] = useState([]);
  const [menuData, setMenuData] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [categoryArticles, setCategoryArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [currentView, setCurrentView] = useState('home');
  const [isChatVisible, setIsChatVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('it'); // Default language
  const [categoryID, setCategoryID] = useState(6); // Default category ID for 'Polo Cavouriano'

  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue = 'IL_TUO_NONCE';

  const switchLanguage = async (lang) => {
  console.log("Lingua selezionata:", lang);
  setCurrentLang(lang);
  setCategoryID(lang === 'en' ? 28 : 6);

  if (selectedPage) {
    console.log("Pagina selezionata prima dello switch:", selectedPage);
    setIsLoading(true);
    try {
      // Ottieni l'ID di traduzione usando l'endpoint personalizzato
      const translationResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/translations/${selectedPage.id}`
      );
      const translatedPageId = translationResponse.data?.[lang];
      console.log("ID della pagina tradotta:", translatedPageId);

      if (translatedPageId) {
        // Determina se il contenuto selezionato è una pagina o un articolo
        let translatedPageResponse = null;
        if (selectedPage.type === 'page') {
          // Recupera la pagina tradotta utilizzando l'ID e la lingua selezionata
          translatedPageResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/pages/${translatedPageId}?lang=${lang}`
          );
        } else if (selectedPage.type === 'post') {
          // Recupera l'articolo tradotto utilizzando l'ID e la lingua selezionata
          translatedPageResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/wp/v2/posts/${translatedPageId}?lang=${lang}`
          );
        }

        console.log("Risposta dalla pagina/articolo tradotto:", translatedPageResponse?.data);

        if (translatedPageResponse && translatedPageResponse.data) {
          setSelectedPage(translatedPageResponse.data);
          setCurrentView(selectedPage.type === 'page' ? 'page' : 'article');
        } else {
          console.error('Traduzione non trovata.');
          setCurrentView('not-found');
        }
      } else {
        console.error('Traduzione non trovata.');
        setCurrentView('not-found');
      }
    } catch (error) {
      console.error('Errore nel caricamento della traduzione:', error);
      setCurrentView('not-found');
    }
    setIsLoading(false);
  }

  const currentUrl = window.location.href;
  const baseUrl = currentUrl.replace(/\/(it|en)\//, `/${lang}/`);
  window.history.replaceState(null, '', baseUrl);
};



const handleMenuItemClick = async (url) => {
  setSelectedPage(null);
  setIsMapVisible(false);
  setIsLoading(true);

  try {
    console.log(`Menu item clicked: ${url}`);

    // Gestisci la navigazione verso la Home
    if (url === '/it/' || url === '/en/') {
      setCurrentView('home');
      setIsLoading(false);
      setIsMenuOpen(false);
      return; // Non serve fare ulteriori chiamate per la home
    }

    // Estrazione dello slug dall'URL
    const slug = url.split('/').filter(Boolean).pop();

    // Prima verifichiamo se è una pagina
    let response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`);
    if (response.data.length > 0) {
      setSelectedPage(response.data[0]);
      setCurrentView('page');
    } else {
      // Se non è una pagina, verifichiamo se è un articolo
      response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/posts?slug=${slug}&lang=${currentLang}`);
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentView('article');
      } else {
        console.error('Pagina o articolo non trovato.');
        setCurrentView('not-found');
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
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=quotes&lang=${lang}`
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

  const fetchInitialData = async (lang = currentLang) => {
    try {
      const menuName = lang === 'en' ? 'menueng' : 'main';
      const menuResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/custom/v1/menu/${menuName}?lang=${lang}`
      );
      const pagesResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?lang=${lang}`
      );
      const articlesResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=${categoryID}&_embed&lang=${lang}`
      );

      setMenuData(menuResponse.data);
      setPages(pagesResponse.data);
      setCategoryArticles(
        articlesResponse.data.map((article) => ({
          ...article,
          imageUrl: article._embedded['wp:featuredmedia']
            ? article._embedded['wp:featuredmedia'][0].source_url
            : 'placeholder-image.png',
        }))
      );
    } catch (error) {
      console.error('Error fetching initial data:', error);
    }
  };

  useEffect(() => {
    fetchInitialData();
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentLang, categoryID]);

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

  const handleFooterIconClick = async (section) => {
    setSelectedPage(null);
    setIsLoading(true);

    if (section === 'home') {
      setCurrentView('home');
    } else if (['premio-cavour', 'quotes', 'faq'].includes(section)) {
      try {
        const response = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${section}&lang=${currentLang}`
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
    } else if (section === 'chat') {
      setCurrentView('chat');
    } else if (section === 'playlist') {
      setCurrentView('playlist');
    }

    setIsLoading(false);
  };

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
          <header className="header">
            <FooterMenu
              onChatIconClick={toggleChat}
              onPlaylistIconClick={togglePlaylist}
              onQuotesIconClick={() => toggleQuotes(currentLang)}
              onPremioCavourIconClick={() => togglePremioCavour(currentLang)}
              onFAQIconClick={toggleFAQ}
              isMenuOpen={isMenuOpen}
              toggleMenu={toggleMenu}
            />
            <div className="logo-container">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentView('home');
                  setSelectedPage(null);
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

            <div
              className={`menu-icon ${isMenuOpen ? 'open' : ''}`}
              onClick={toggleMenu}
            >
              <i className="fa fa-bars"></i>
            </div>
          </header>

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
    {/* Aggiunta di un elemento "Home" esplicito */}
    <li>
      <a
        href={`/${currentLang}/`}
        onClick={(e) => {
          e.preventDefault();
          handleMenuItemClick('home');
        }}
      >
        Home
      </a>
    </li>
  </ul>
</nav>



          <div className="main-content">
            {currentView === 'home' && (
              <div className="category-articles">
                {categoryArticles.map((article) => (
                  <div
                    key={article.id}
                    className="article"
                    onClick={() => handleReadMoreClick(article.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <img
                      src={article.imageUrl || 'placeholder-image.png'}
                      alt={article.title.rendered}
                    />
                    <button
                      onClick={() => handleReadMoreClick(article.id)}
                      className="btn btn-primary btn-lg"
                    >
                      {currentLang === 'en' ? 'Discover' : 'Scopri'} {article.title.rendered}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {currentView === 'category' && (
              <div className="category-articles">
                <h2 className="news-title">News</h2>
                {categoryArticles.map((article) => {
                  const articleDate = new Date(article.date);
                  const formattedDate = new Intl.DateTimeFormat('it-IT', {
                    dateStyle: 'full',
                  }).format(articleDate);

                  return (
                    <div
                      key={article.id}
                      className="article"
                      onClick={() => handleReadMoreClick(article.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <h4
                        dangerouslySetInnerHTML={{ __html: article.title.rendered }}
                      ></h4>
                      <p className="article-date">{formattedDate}</p>
                      <div
                        dangerouslySetInnerHTML={{ __html: article.excerpt.rendered }}
                      ></div>
                      <button
                        onClick={() => handleReadMoreClick(article.id)}
                        className="btn btn-primary btn-lg"
                      >
                        Leggi
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {currentView === 'map' && isMapVisible && (
              <>
                <h2 className="map-title">Come arrivare</h2>
                <MyMapComponent />
              </>
            )}

            {currentView === 'page' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h1
                    dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }}
                  />
                  <div
                    dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }}
                  />
                </div>
              </div>
            )}

            {currentView === 'article' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h3
                    dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }}
                  />
                  {selectedPage.date && (
                    <p className="article-date">
                      {new Intl.DateTimeFormat(currentLang === 'en' ? 'en-US' : 'it-IT', {
                        dateStyle: 'long',
                      }).format(new Date(selectedPage.date))}
                    </p>
                  )}
                  <div
                    dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }}
                  />
                </div>
              </div>
            )}

            {currentView === 'chat' && <ChatBot endpoint={apiEndpoint} nonce={nonceValue} />}
            {currentView === 'playlist' && <Playlist />}
            {currentView === 'quotes' && <QuotesCarousel />}
            {currentView === 'premio-cavour' && selectedPage && (
              <div className="content-container">
                <div className="page-content">
                  <h1
                    dangerouslySetInnerHTML={{ __html: selectedPage.title.rendered }}
                  />
                  <div
                    dangerouslySetInnerHTML={{ __html: selectedPage.content.rendered }}
                  />
                </div>
              </div>
            )}
            {currentView === 'faq' && <VideoFAQ />}
          </div>
        </div>
      )}
    </AudioProvider>
  );
};

export default App;