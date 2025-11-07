// FooterMenuMemoriale.js

import React from 'react';
import {
  FaHome,
  FaMapMarkedAlt,
  FaGlasses,
  FaItunesNote,
  FaCamera,
  FaQrcode,
  FaQuestionCircle,
  FaCompass,
  FaUniversity
} from 'react-icons/fa';

const FooterMenu = ({
  onMapIconClick,
  onARIconClick,
  onPlaylistIconClick,
  onScanIconClick,      // nuovo prop
  currentLang,
  onQRIconClick,
  onFAQIconClick,
  onCompassIconClick,
  onTombIconClick
  
}) => {
	
	// slug delle due versioni della pagina “Inno Nazionale”
    const playlistSlug = currentLang === 'it'
    ? '/storia-dell-inno-nazionale-italiano'
    : '/history-of-the-italian-national-anthem';

    // titolo tooltip dinamico
    const playlistTitle = currentLang === 'it'
    ? 'Storia dell’inno nazionale italiano'
    : 'History of the Italian national anthem';
	
	
	// slug delle due versioni della pagina “Inno Nazionale”
    const thetombSlug = currentLang === 'it'
    ? '/la-tomba'
    : '/the-tomb';

    // titolo tooltip dinamico
    const thetombTitle = currentLang === 'it'
    ? 'La tomba'
    : 'The tomb';
	
	const faqSlug = currentLang === 'it' ? '/faq-video' : '/video-faq';
    const faqTitle = currentLang === 'it' ? 'FAQ Video' : 'Video FAQs';

	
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
	  
	  
	  <a
  href={thetombSlug}
   className="icon university-icon"
   title={thetombTitle}
   onClick={e => {
     e.preventDefault();        // blocca il reload
     onTombIconClick();     // chiama toggleTomb()
   }}
 >
   <FaUniversity title="La tomba" />
 </a>
	  
	  
	  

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

      <a
  href={faqSlug}
  className="icon faq-icon"
  title={faqTitle}
  onClick={e => {
    e.preventDefault();     // niente reload
    onFAQIconClick();       // delega al parent (come FaUniversity/Playlist)
  }}
>
  <FaQuestionCircle />
</a>

      
    </div>
  );
};

export default FooterMenu;