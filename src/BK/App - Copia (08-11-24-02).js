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

  // Funzione per caricare gli articoli di una categoria specifica
const loadCategoryArticles = async (lang, categorySlug) => {
  try {
    const categoryResponse = await axios.get(
      `https://francescor65.sg-host.com/wp-json/wp/v2/categories?slug=${categorySlug}`
    );

    if (categoryResponse.data.length > 0) {
      const categoryId = categoryResponse.data[0].id;
      console.log("ID della categoria trovata:", categoryId);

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
        console.log("Articoli della categoria caricati:", articlesResponse.data);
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
    console.error('Errore durante il caricamento degli articoli della categoria:', error);
    setCurrentView('not-found');
  }
};

const switchLanguage = async (lang) => {
  console.log("Lingua selezionata:", lang);
  
  // Aggiorna la lingua attuale
  setCurrentLang(lang);

  // Inizia il caricamento
  setIsLoading(true);

  try {
    switch (currentView) {
      case 'category':
        const categorySlug = lang === 'en' ? 'news-en' : 'novita';
        console.log("Caricamento categoria con slug:", categorySlug);
        await loadCategoryArticles(lang, categorySlug);
        break;

      case 'article':
      case 'page':
        if (selectedPage) {
          console.log("Pagina selezionata prima dello switch:", selectedPage);

          const translationResponse = await axios.get(
            `https://francescor65.sg-host.com/wp-json/custom/v1/translations/${selectedPage.id}`
          );
          const translatedPageId = translationResponse.data?.[lang];
          console.log("ID della pagina tradotta:", translatedPageId);

          if (translatedPageId) {
            const translatedPageResponse = await axios.get(
              `https://francescor65.sg-host.com/wp-json/wp/v2/${selectedPage.type === 'page' ? 'pages' : 'posts'}/${translatedPageId}?lang=${lang}`
            );

            if (translatedPageResponse && translatedPageResponse.data) {
              setSelectedPage(translatedPageResponse.data);
              setTimeout(() => {
                setCurrentView(selectedPage.type === 'page' ? 'page' : 'article');
                setIsLoading(false);
              }, 100); // Aggiungi un leggero ritardo per garantire che lo stato venga aggiornato correttamente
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

      case 'quotes':
case 'premio-cavour':
  let pageSlug = currentView;

  // Gestisci gli slug per le diverse lingue
  if (currentView === 'premio-cavour' && lang === 'en') {
    pageSlug = 'cavour-contest'; // Slug per la versione inglese di "premio-cavour"
  } else if (currentView === 'quotes' && lang === 'en') {
    pageSlug = 'quotes'; // Se è diverso, puoi cambiarlo; altrimenti rimane lo stesso
  }

  console.log(`Caricamento della pagina ${pageSlug} nella lingua: ${lang}`);

  try {
    const response = await axios.get(
      `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${pageSlug}&lang=${lang}`
    );

    if (response.data.length > 0) {
      setSelectedPage(response.data[0]);
      setCurrentView('page');
    } else {
      console.error('Pagina non trovata.');
      setSelectedPage(null);
      setCurrentView('not-found');
    }
  } catch (error) {
    console.error('Errore durante il caricamento della pagina:', error);
    setSelectedPage(null);
    setCurrentView('not-found');
  }

  setIsLoading(false);
  break;


      case 'faq':
      case 'chat':
      case 'playlist':
        console.log(`Sezione ${currentView} non necessita di traduzione. Nessuna azione.`);
        setIsLoading(false);
        break;

      default:
        console.log("Sto chiamando fetchInitialData per la home");
        await fetchInitialData(lang);
        setCurrentView('home');
        setIsLoading(false);
        break;
    }
  } catch (error) {
    console.error('Errore durante il cambio di lingua:', error);
    setCurrentView('not-found');
    setIsLoading(false);
  }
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
      `https://francescor65.sg-host.com/wp-json/wp/v2/posts?categories=${lang === 'en' ? 28 : 6}&_embed&lang=${lang}`
    );

    console.log('Articoli iniziali caricati:', articlesResponse.data);

    setMenuData(menuResponse.data);
    setPages(pagesResponse.data);
    setCategoryArticles(
      articlesResponse.data.map((article) => ({
        ...article,
        imageUrl: article._embedded?.['wp:featuredmedia']
          ? article._embedded['wp:featuredmedia'][0].source_url
          : 'placeholder-image.png',
      }))
    );
    setCurrentView('home');
  } catch (error) {
    console.error('Error fetching initial data:', error);
    setCurrentView('not-found');
  }
};

const handleMenuItemClick = async (url) => {
  setSelectedPage(null);
  setIsMapVisible(false);
  setIsLoading(true);

  try {
    console.log(`Menu item clicked: ${url}`);

    // Gestisci la navigazione verso la Home
    if (url === '/it/' || url === '/en/' || url === `/${currentLang}/`) {
      console.log("Navigazione verso la home");
      setCurrentView('home');
      await fetchInitialData(currentLang); // Ricarica gli articoli iniziali nella lingua corretta
      setIsLoading(false);
      setIsMenuOpen(false);
      return; // Non serve fare ulteriori chiamate per la home
    }

    // Estrazione dello slug dall'URL
    const segments = url.split('/').filter(Boolean);
    const slug = segments.pop();

    // Verifica se il link riguarda una categoria
    if (segments.includes('category')) {
      // Ottieni l'ID della categoria usando lo slug della categoria
      const categoryResponse = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/categories?slug=${slug}`
      );

      if (categoryResponse.data.length > 0) {
        const categoryId = categoryResponse.data[0].id;

        // Esegui una chiamata per ottenere gli articoli di quella categoria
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
      // Prima verifichiamo se è una pagina
      let response = await axios.get(
        `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${currentLang}`
      );
      if (response.data.length > 0) {
        setSelectedPage(response.data[0]);
        setCurrentView('page');
      } else {
        // Se non è una pagina, verifichiamo se è un articolo
        response = await axios.get(
          `https://francescor65.sg-host.com/wp-json/wp/v2/posts?slug=${slug}&lang=${currentLang}`
        );
        if (response.data.length > 0) {
          setSelectedPage(response.data[0]);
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
  <div className="logo-container">
   <a
  href="/"
  onClick={async (e) => {
    e.preventDefault();
    setIsLoading(true); // Avvia il caricamento per indicare che la pagina si sta caricando
    setCurrentView('home');
    setSelectedPage(null);

    // Ricarica i dati iniziali per la home nella lingua corrente
    await fetchInitialData(currentLang);
    
    setIsLoading(false); // Una volta che i dati sono stati caricati, interrompi il caricamento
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

  {/* Menu con le icone nel footer (resta nell'header per la navigazione) */}
  <FooterMenu
    onChatIconClick={toggleChat}
    onPlaylistIconClick={togglePlaylist}
    onQuotesIconClick={() => toggleQuotes(currentLang)}
    onPremioCavourIconClick={() => togglePremioCavour(currentLang)}
    onFAQIconClick={toggleFAQ}
    isMenuOpen={isMenuOpen}
    toggleMenu={toggleMenu}
  />

  {/* Switcher della lingua */}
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
    <h2>{currentLang === 'en' ? 'News' : 'Notizie'}</h2>
    {categoryArticles.map((article) => {
      const articleDate = new Date(article.date);
      const formattedDate = new Intl.DateTimeFormat(currentLang === 'en' ? 'en-US' : 'it-IT', {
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