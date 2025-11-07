// FooterMenu.js

import React from 'react';
import {
  FaHome,
  FaMapMarkedAlt,
  FaGlasses,
  FaItunesNote,
  FaCamera,
  FaQrcode,
  FaQuestionCircle,
  FaCompass
} from 'react-icons/fa';

const FooterMenu = ({
  onMapIconClick,
  onARIconClick,
  onPlaylistIconClick,
  onScanIconClick,      // nuovo prop
  currentLang,
  onQRIconClick,
  onFAQIconClick,
  onCompassIconClick
  
}) => {
	
	// slug delle due versioni della pagina “Inno Nazionale”
    const playlistSlug = currentLang === 'it'
    ? '/storia-dell-inno-nazionale-italiano'
    : '/history-of-the-italian-national-anthem';

    // titolo tooltip dinamico
    const playlistTitle = currentLang === 'it'
    ? 'Storia dell’inno nazionale italiano'
    : 'History of the Italian national anthem';
	
	
	
  return (
    <div className="footer-menu">
      <a href="/" className="icon home-icon">
        <FaHome title="Home" />
      </a>

      <div onClick={onMapIconClick} className="icon map-icon">
        <FaMapMarkedAlt title="Mappa" />
      </div>

      {/* Bussola Botanica 
      <div onClick={onCompassIconClick} className="icon compass-icon">
        <FaCompass title="Bussola Botanica" />
      </div>*/}
	  
	   {/* Nuova icona “Scatta e riconosci icon scan-icon FaCamera” */}
      <div onClick={onScanIconClick} className="icon compass-icon">
        <FaCompass title="Scatta e riconosci" />
      </div>

      <div onClick={onARIconClick} className="icon premio-cavour-icon">
        <FaGlasses title="Premio Cavour" />
      </div>

      {/*<div onClick={onPlaylistIconClick} className="icon playlist-icon">
        <FaItunesNote title="Playlist risorgimentale" />
      </div>*/}
	  
	  <a
  href={playlistSlug}
   className="icon playlist-icon"
   title={playlistTitle}
   onClick={e => {
     e.preventDefault();        // blocca il reload
     onPlaylistIconClick();     // chiama togglePlaylist()
   }}
 >
   <FaItunesNote />
 </a>
	  
	  
	  

     {/*<div onClick={onQRIconClick} className="icon qrscanner-icon">
        <FaQrcode title="QR Scanner" />
      </div>*/}

      <div onClick={onFAQIconClick} className="icon faq-icon">
        <FaQuestionCircle title="FAQ Video" />
      </div>

      
    </div>
  );
};

export default FooterMenu;