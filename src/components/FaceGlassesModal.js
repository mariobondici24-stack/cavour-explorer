// FaceGlassesModal.js
import React from 'react';
import { createPortal } from 'react-dom';

export default function FaceGlassesModal({ url, isOpen, onClose }) {
  if (!isOpen) return null;

  const modal = (
    <div
      className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full max-w-4xl max-h-[90vh] bg-white rounded-lg overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <button
          className="absolute top-2 right-2 px-2 py-1 bg-gray-800 text-white rounded"
          onClick={onClose}
        >
          Chiudi
        </button>
        <iframe
          src={url}
          className="w-full h-full"
          sandbox="allow-scripts allow-same-origin allow-popups allow-downloads"
          allow="camera; microphone; fullscreen; encrypted-media; downloads"
          style={{ border: 'none' }}
        />
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
