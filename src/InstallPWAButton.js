import React, { useState, useEffect } from 'react';

const InstallPWAButton = () => {
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      // Previene il mini-infobar di default di Chrome
      e.preventDefault();
      // Salva l'evento per essere utilizzato in seguito
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Pulizia dell'evento
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = (e) => {
    e.preventDefault(); // Previene il comportamento di default del link
    if (installPrompt) {
      installPrompt.prompt(); // Mostra il prompt di installazione
      installPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('Utente ha accettato l\'installazione della PWA');
        } else {
          console.log('Utente ha rifiutato l\'installazione della PWA');
        }
        setInstallPrompt(null); // Resetta l'evento memorizzato
      });
    }
  };

  return (
    installPrompt && (
      <ul><li><a href="#" onClick={handleInstallClick} className="install-link">
        <b>Installa App</b>
      </a></li></ul>
    )
  );
};

export default InstallPWAButton;
