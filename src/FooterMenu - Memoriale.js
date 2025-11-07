import React from 'react';
import { FaHome, FaMapMarkedAlt, FaGlasses, FaItunesNote, FaQrcode, FaQuestionCircle } from 'react-icons/fa';

const FooterMenu = ({
  onMapIconClick,
  onPremioCavourIconClick,
  onPlaylistIconClick,
  onQRIconClick,
  onFAQIconClick,
}) => {
  return (
    <div className="footer-menu">
      <a href="/" className="icon home-icon">
        <FaHome className="icon" title="Home" />
      </a>
      <div onClick={onMapIconClick} className="icon map-icon">
        <FaMapMarkedAlt title="Mappa" />
      </div>
      <div onClick={onPremioCavourIconClick} className="icon premio-cavour-icon">
        <FaGlasses title="Premio Cavour" />
      </div>
      <div onClick={onPlaylistIconClick} className="icon playlist-icon">
        <FaItunesNote title="Playlist risorgimentale" />
      </div>
      <div onClick={onQRIconClick} className="icon qrscanner-icon">
        <FaQrcode title="QR Scanner" />
      </div>
      <div onClick={onFAQIconClick} className="icon faq-icon">
        <FaQuestionCircle title="FAQ Video" />
      </div>
    </div>
  );
};

export default FooterMenu;
