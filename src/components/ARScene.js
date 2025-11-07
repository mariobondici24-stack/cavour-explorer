import React, { useEffect, useState } from 'react';

// Funzione helper per rilevare se siamo su iOS
function isIOS() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

const ARScene = () => {
  const [sessionStarted, setSessionStarted] = useState(false);

  useEffect(() => {
    // Se A-Frame non è già presente, caricalo dinamicamente
    if (!window.AFRAME) {
      const script = document.createElement('script');
      script.src = 'https://aframe.io/releases/1.3.0/aframe.min.js';
      script.async = true;
      script.onload = () => {
        console.log('A-Frame loaded successfully');
      };
      document.head.appendChild(script);
    }
  }, []);

  // Funzione per richiedere la sessione AR
  const enterAR = async () => {
    if (navigator.xr) {
      try {
        const session = await navigator.xr.requestSession('immersive-ar', {
          requiredFeatures: ['local']
        });
        console.log('AR session started:', session);
        setSessionStarted(true);
      } catch (err) {
        console.error('Error starting AR session:', err);
      }
    } else {
      console.error('WebXR not available');
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh' }}>
      {/* Mostra il pulsante solo se non siamo su iOS */}
      {!sessionStarted && !isIOS() && (
        <button
          style={{
            position: 'absolute',
            zIndex: 3000,
            top: '10%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 20px',
            fontSize: '16px'
          }}
          onClick={enterAR}
        >
          Entra AR
        </button>
      )}

      <a-scene
        embedded
        xr="mode: immersive-ar; referenceSpaceType: local;"
        vr-mode-ui="enabled: false"
        renderer="antialias: true; logarithmicDepthBuffer: true"
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      >
        {/* Camera AR con cursore per interazioni */}
        <a-camera position="0 0 0">
          <a-cursor color="#FF0000"></a-cursor>
        </a-camera>
        {/* Marker AR di esempio: una scatola verde posizionata a 2 metri in avanti */}
        <a-entity
          geometry="primitive: box"
          material="color: green; opacity: 0.8"
          position="0 0 -2"
        ></a-entity>
      </a-scene>
    </div>
  );
};

export default ARScene;
