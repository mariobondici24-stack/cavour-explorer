import React from 'react';
import { createPortal } from 'react-dom';
import FaceSceneWithUI from './FaceSceneWithUI';

export default function FaceModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position:        'fixed',
        top:             0,
        left:            0,
        width:           '100vw',
        height:          '100vh',
        backgroundColor: 'rgba(0,0,0,0.75)',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        zIndex:          9999,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position:       'relative',
          width:          '90vw',
          height:         '90vh',
          backgroundColor:'#000',
          borderRadius:   '8px',
          overflow:       'hidden',
        }}
      >
        <button
          onClick={onClose}
          style={{
            position:   'absolute',
            top:        12,
            right:      12,
            zIndex:     10000,
            padding:    '6px 10px',
            background: '#fff',
            border:     'none',
            borderRadius:4,
            cursor:     'pointer',
          }}
        >✕</button>
        <FaceSceneWithUI />
      </div>
    </div>,
    document.body
  );
}
