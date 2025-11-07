import React, { useState, useEffect } from 'react';

const InstallBanner = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [bannerMessage, setBannerMessage] = useState('');

  useEffect(() => {
    let message = '';
    const userAgent = navigator.userAgent;
    const platform = navigator.platform;

    // Raffiniamo il rilevamento per iOS
    const isIOS = /iPad|iPhone|iPod/.test(platform) || (platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isMacOS = !isIOS && /Mac/.test(platform);
    
    if (/chrome|chromium|crios|edg/i.test(userAgent) && !isIOS) {
      message = "Clicca sull'icona del menu (tre punti verticali) per aprire le opzioni del browser e seleziona 'Installa app'.";
    } else if (isIOS) {
      message = "Tocca l'icona di condivisione nella barra del browser, poi 'Aggiungi a Schermata Home'.";
    } else if (isMacOS) {
      message = "Su macOS, aggiungi questa pagina ai tuoi segnalibri o trascinala nella barra degli strumenti per un accesso rapido.";
    } else if (/firefox|fxios/i.test(userAgent)) {
      message = "Per un accesso rapido, aggiungi questa pagina ai tuoi segnalibri o alla barra degli strumenti.";
    }

    const bannerClosed = localStorage.getItem('bannerClosed');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone || document.referrer.includes('android-app://');

    if (!isStandalone && !bannerClosed && message) {
      setBannerMessage(message);
      setShowBanner(true);
    }
  }, []);

  const handleCloseBanner = () => {
    localStorage.setItem('bannerClosed', 'true');
    setShowBanner(false);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      backgroundColor: 'lightblue',
      padding: '10px',
      textAlign: 'center',
      fontSize: '16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
	  zIndex: 1002,
	  
    }}>
      <span style={{ flex: 1 }}>
        {bannerMessage}
      </span>
      <button onClick={handleCloseBanner} style={{
        marginLeft: '20px',
        backgroundColor: 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: 'black',
        fontSize: '24px',
      }}>
        ×
      </button>
    </div>
  );
};

export default InstallBanner;
