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
import GeolocationGuard from './GeolocationGuard';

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

  const toggleChat = () => {
    setIsChatVisible(true);
    setCurrentView('chat');
  };

  const togglePlaylist = () => {
    setIsChatVisible(false);
    setCurrentView('playlist');
  };

  const toggleQuotes = () => {
    setIsChatVisible(false);
    setCurrentView('quotes');
  };

  const togglePremioCavour = async () => {
    setIsChatVisible(false);
    setIsLoading(true);
    setCurrentView('premio-cavour');

    try {
      const response = await axios.get('https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=premio-cavour');
      if (response.data && response.data.length > 0) {
        setSelectedPage(response.data[0]);
      } else {
        setSelectedPage(null);
      }
    } catch (error) {
      console.error('Errore nel recupero della pagina Premio Cavour:', error);
      setSelectedPage(null);
    }

    setIsLoading(false);
  };

  const toggleFAQ = () => {
    setIsChatVisible(false);
    setCurrentView('faq');
  };

  const apiEndpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';
  const nonceValue = 'IL_TUO_NONCE';

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const menuResponse = await axios.get('https://francescor65.sg-host.com/wp-json/custom/v1/menu/main');
        const pagesResponse = await axios.get('https://francescor65.sg-host.com/wp-json/wp/v2/pages');
        const articlesResponse = await axios.get('https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=6&_embed');

        setMenuData(menuResponse.data);
        setPages(pagesResponse.data);
        setCategoryArticles(
          articlesResponse.data.map(article => ({
            ...article,
            imageUrl: article._embedded['wp:featuredmedia']
              ? article._embedded['wp:featuredmedia'][0].source_url
              : 'placeholder-image.png',
          }))
        );
      } catch (error) {
        console.error('Errore nel recupero dei dati iniziali:', error);
      }
    };
    fetchInitialData();

    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000); // 2 seconds

    return () => clearTimeout(timer);
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleReadMoreClick = async (articleId) => {
    setIsLoading(true);
    try {
      const response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/posts/${articleId}?_embed`);
      setSelectedPage(response.data);
      setCurrentView('article');
    } catch (error) {
      console.error("Errore nel caricamento dell'articolo:", error);
    }

    setIsLoading(false);
  };

 const handleMenuItemClick = async (url, title) => {
    setSelectedPage(null);
    setIsMapVisible(false);
    setIsLoading(true);
    setIsChatVisible(false);

    console.log(`Menu item clicked: ${title} - ${url}`);

    try {
        const slug = url.split('/').filter(Boolean).pop();

        if (title === 'Come arrivare') {
            console.log('Attivato: Come arrivare');
            setCurrentView('map');
            setIsMapVisible(true);
        } else {
            // Tentare di recuperare come pagina
            let response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}`);
            if (response.data.length > 0) {
                setSelectedPage(response.data[0]);
                setCurrentView('page');
            } else {
                // Tentare di recuperare come post
                response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/posts?slug=${slug}`);
                if (response.data.length > 0) {
                    setSelectedPage(response.data[0]);
                    setCurrentView('article');
                } else {
                    // Tentare di recuperare come categoria
                    response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/categories?slug=${slug}`);
                    const categoryId = response.data[0]?.id;
                    if (categoryId) {
                        console.log(`Caricamento articoli per categoria: ${slug}`);
                        const articlesResponse = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=${categoryId}&_embed`);
                        setCategoryArticles(
                            articlesResponse.data.map(article => ({
                                ...article,
                                imageUrl: article._embedded['wp:featuredmedia']
                                  ? article._embedded['wp:featuredmedia'][0].source_url
                                  : 'placeholder-image.png',
                            }))
                        );
                        setCurrentView('category');
                    } else {
                        console.error('Nessuna pagina, post o categoria trovata.');
                        setCurrentView('not-found');
                    }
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

  return (
    <AudioProvider>
      <GeolocationGuard>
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
                onQuotesIconClick={toggleQuotes}
                onPremioCavourIconClick={togglePremioCavour}
                onFAQIconClick={toggleFAQ}
                isMenuOpen={isMenuOpen}
                toggleMenu={toggleMenu}
              />
              <div className="logo-container">
                <a href="/">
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
                      href="/"
                      onClick={(e) => {
                        e.preventDefault();
                        handleMenuItemClick(menuItem.url, menuItem.title);
                      }}
                    >
                      {menuItem.title}
                    </a>
                  </li>
                ))}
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
                        Scopri {article.title.rendered}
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
                    {selectedPage.type === 'article' && selectedPage.date && (
                      <p className="article-date">
                        {new Intl.DateTimeFormat('it-IT', {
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
      </GeolocationGuard>
    </AudioProvider>
  );
};

export default App;
