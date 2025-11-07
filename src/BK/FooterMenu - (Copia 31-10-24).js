import React from 'react';
import { FaHome, FaRegComments, FaGlasses, FaItunesNote, FaQuoteLeft, FaQuestionCircle } from 'react-icons/fa';

const FooterMenu = ({
  onChatIconClick,
  isMenuOpen,
  toggleMenu,
  onPlaylistIconClick,
  onQuotesIconClick,
  onPremioCavourIconClick,
  onFAQIconClick, // Aggiungi la proprietà per gestire il click dell'icona FAQ
}) => {
  const handleChatIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onChatIconClick();
  };

  const handlePlaylistIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onPlaylistIconClick();
  };

  const handleQuotesIconClick = () => {
    if (isMenuOpen) {
      toggleMenu();
    }
    onQuotesIconClick();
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
      <a href="/" className="icon home-icon"><FaHome className="icon" title="Home" /></a>
      <div onClick={handleChatIconClick} className="icon chat-icon">
        <FaRegComments title="Chatta con Cavour" />
      </div>
      <div onClick={handlePremioCavourIconClick} className="icon premio-cavour-icon">
        <FaGlasses title="Premio Cavour" />
      </div>
      <div onClick={handlePlaylistIconClick} className="icon playlist-icon">
        <FaItunesNote title="Playlist risorgimentale" />
      </div>
      <div onClick={handleQuotesIconClick} className="icon quotes-icon">
        <FaQuoteLeft title="Citazioni" />
      </div>
      <div onClick={handleFAQIconClick} className="icon faq-icon">
        <FaQuestionCircle title="FAQ Video" />
      </div>
    </div>
  );
};

export default FooterMenu;
