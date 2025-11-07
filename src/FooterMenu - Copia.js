import React from 'react';
import { FaHome, FaMapMarkedAlt, FaGlasses, FaItunesNote, FaQrcode, FaQuestionCircle } from 'react-icons/fa';

const FooterMenu = ({
  onChatIconClick,
  onPlaylistIconClick,
  onQuotesIconClick,
  onPremioCavourIconClick,
  onFAQIconClick,
  onMapIconClick,
  onQRIconClick,  // Rinominato per essere coerente
  isMenuOpen,
  toggleMenu,
}) => {
  const handleMapIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onMapIconClick();
  };

  const handlePlaylistIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onPlaylistIconClick();
  };

  const handleQRIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onQRIconClick();
  };

  const handlePremioCavourIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onPremioCavourIconClick();
  };

  const handleFAQIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onFAQIconClick();
  };

  return (
    <div className="footer-menu">
      <a href="/" className="icon home-icon">
        <FaHome className="icon" title="Home" />
      </a>
      <div onClick={handleMapIconClick} className="icon map-icon">
        <FaMapMarkedAlt title="Mappa" />
      </div>
      <div onClick={handlePremioCavourIconClick} className="icon premio-cavour-icon">
        <FaGlasses title="Premio Cavour" />
      </div>
      <div onClick={handlePlaylistIconClick} className="icon playlist-icon">
        <FaItunesNote title="Playlist risorgimentale" />
      </div>
      <div onClick={handleQRIconClick} className="icon qrscanner-icon">
        <FaQrcode title="QR Scanner" />
      </div>
      <div onClick={handleFAQIconClick} className="icon faq-icon">
        <FaQuestionCircle title="FAQ Video" />
      </div>
    </div>
  );
};

export default FooterMenu;
