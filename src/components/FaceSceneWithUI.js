import React, { useEffect, useRef } from 'react';

export default function FaceSceneWithUI() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const { XR8, XRExtras } = window;
    if (!XR8 || !XRExtras) {
      console.error('8th Wall non caricato!');
      return;
    }

    // Registra i moduli: face-filter, snapshot‐UI e social‐share‐UI
    XR8.addCameraPipelineModules([
      XRExtras.pipeline.face,     // il face‐mesh / face‐filters
      XRExtras.pipeline.snapshot, // il bottone “Scatta foto” + download
      XRExtras.pipeline.share,    // il bottone “Condividi”
    ]);

    // Avvia XR8 sul canvas
    XR8.run({ canvas: canvasRef.current });

    return () => {
      // Ferma XR8 quando il componente si smonta
      try { XR8.stop(); } catch (e) { /* ignora */ }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}
