import React from 'react';

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '80vh',
    overflowY: 'auto',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    position: 'relative',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px',
    borderBottom: '1px solid #eee',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '1.2rem',
    cursor: 'pointer',
  },
  content: {
    padding: '16px',
  },
  image: {
    width: '100%',
    height: 'auto',
    borderRadius: '4px',
    marginBottom: '12px',
  },
};

const ModalLuogo = ({ place, details, onClose }) => (
  <div style={styles.overlay} onClick={onClose}>
    <div style={styles.modal} onClick={e => e.stopPropagation()}>
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>{place.nome}</h2>
        <button onClick={onClose} style={styles.closeButton} aria-label="Chiudi">×</button>
      </div>
      <div style={styles.content}>
        {details ? (
          <>
            {details._embedded?.['wp:featuredmedia']?.[0]?.source_url && (
              <img
                src={details._embedded['wp:featuredmedia'][0].source_url}
                alt={place.nome}
                style={styles.image}
              />
            )}
            <div
              dangerouslySetInnerHTML={{ __html: details.content.rendered }}
            />
          </>
        ) : (
          <p>Caricamento in corso…</p>
        )}
      </div>
    </div>
  </div>
);

export default ModalLuogo;
