// src/LoadingScreen.js

import React from 'react';
import './LoadingScreen.css';

const LoadingScreen = () => {
  return (
    <div className="loading-screen">
      <img src="https://francescor65.sg-host.com/wp-content/reactpress/apps/my-app/build/logo512.png" alt="Logo" className="loading-logo" />
      <h1 className="loading-text">Cavour Explorer</h1>
    </div>
  );
};

export default LoadingScreen;
