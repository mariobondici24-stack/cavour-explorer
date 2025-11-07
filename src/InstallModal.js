import React, { useState, useEffect } from 'react';
import Modal from 'react-bootstrap/Modal';
import Button from 'react-bootstrap/Button';

const InstallModal = () => {
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState('');
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    const isSafari = /^((?!chrome|android).)*safari/i.test(userAgent);
    const isMacOS = navigator.platform.indexOf('Mac') > -1;

    if (isSafari && isMacOS) {
      // Safari su macOS
      setModalContent("Per installare questa app su Safari: vai su 'File' > 'Salva con nome...' per aggiungere questa app ai tuoi preferiti.");
      setShowModal(true);
      setShowInstallButton(false); // Nasconde il pulsante di installazione per Safari
    } else {
      // Ascolta l'evento beforeinstallprompt su browser che lo supportano (es. Chrome)
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault(); // Impedisci il prompt automatico
        setModalContent("Clicca su 'Installa' per aggiungere l'app alla tua schermata Home.");
        setShowModal(true);
        setShowInstallButton(true); // Mostra il pulsante di installazione
      });
    }

    // Pulizia
    return () => {
      window.removeEventListener('beforeinstallprompt', () => {});
    };
  }, []);

  const handleClose = () => setShowModal(false);

  const handleInstallClick = (e) => {
    // Logica per gestire l'installazione
    console.log("Installazione...");
    setShowModal(false); // Potresti voler chiudere il modal qui
  };

  return (
    <Modal show={showModal} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Installa l'App</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>{modalContent}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose}>Chiudi</Button>
        {showInstallButton && <Button variant="primary" onClick={handleInstallClick}>Installa</Button>}
      </Modal.Footer>
    </Modal>
  );
};

export default InstallModal;
