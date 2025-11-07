import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Stili inline di esempio, sostituisci o sposta in CSS
const overlayStyle = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 9999
};
const modalStyle = {
  position: 'relative', width: '90vw', height: '90vh',
  backgroundColor: '#000', borderRadius: '8px', overflow: 'hidden'
};
const uiStyle = {
  position: 'absolute', bottom: 16, left: 0, right: 0,
  display: 'flex', justifyContent: 'center', gap: '1rem',
  zIndex: 10000
};
const buttonStyle = {
  padding: '8px 12px', background: '#fff', border: 'none',
  borderRadius: '4px', cursor: 'pointer'
};
const closeStyle = {
  position: 'absolute', top: 12, right: 12, padding: '6px 10px',
  background: '#fff', border: 'none', borderRadius: '4px',
  cursor: 'pointer', zIndex: 10001
};

export default function FaceModalManual({ isOpen, onClose }) {
  const canvasRef = useRef(null);
  const [snapshotBlob, setSnapshot] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const { XR8 } = window;
    XR8.addCameraPipelineModules([ XR8.pipeline.face ]); // solo face
    XR8.run({ canvas: canvasRef.current });

    return () => {
      try { XR8.stop(); } catch {}
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return createPortal(
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={e => e.stopPropagation()}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />

        <div style={uiStyle}>
          {/* 1) Bottone “Scatta” */}
          <button
            style={buttonStyle}
            onClick={() => {
              const canvas = canvasRef.current;
              canvas.toBlob(blob => setSnapshot(blob), 'image/png');
            }}
          >
            📸 Scatta
          </button>

          {/* 2) Bottone “Salva” */}
          {snapshotBlob && (
            <a
              href={URL.createObjectURL(snapshotBlob)}
              download="scatto-ar.png"
              style={buttonStyle}
            >
              📥 Salva
            </a>
          )}

          {/* 3) Bottone “Condividi” */}
          {snapshotBlob && (
            <button
              onClick={async () => {
                if (navigator.share) {
                  try {
                    await navigator.share({
                      files: [new File(
                        [snapshotBlob],
                        'scatto-ar.png',
                        { type: snapshotBlob.type }
                      )],
                      title: 'Scatto AR',
                      text:  'Guarda il mio effetto facciale!',
                    });
                  } catch (err) {
                    console.warn('Share fallito:', err);
                  }
                } else {
                  alert('Condivisione non supportata');
                }
              }}
              style={buttonStyle}
            >
              📤 Condividi
            </button>
          )}
        </div>

        <button onClick={onClose} style={closeStyle}>✕</button>
      </div>
    </div>,
    document.body
  );
}