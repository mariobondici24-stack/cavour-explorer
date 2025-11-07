import React from "react";

const ModalAlbero = ({ tree, details, onClose }) => {
  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2>{tree.nome}</h2>
          <button onClick={onClose} style={styles.closeButton}>✖</button>
        </div>

        <div style={styles.content}>
          {details ? (
            <>
			{details._embedded?.['wp:featuredmedia']?.[0]?.source_url && (
                <img
                  src={details._embedded['wp:featuredmedia'][0].source_url}
                  alt={tree.nome}
                  style={styles.image}
                />
              )}
			
              <p dangerouslySetInnerHTML={{ __html: details.content.rendered }} />
              
            </>
          ) : (
            <p>Caricamento in corso...</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 📌 Miglioriamo lo stile per centrare il modal e permettere lo scroll
const styles = {
  overlay: {
    position: "fixed",
    top: 0, left: 0, width: "100%", height: "100%",
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",  // 📌 CENTRA VERTICALMENTE
    justifyContent: "center", // 📌 CENTRA ORIZZONTALMENTE
    zIndex: 3000
  },
  modal: {
    backgroundColor: "white",
    padding: "20px",
    borderRadius: "10px",
    width: "90%", // 📌 Evita che il modal sia troppo grande su schermi piccoli
    maxWidth: "600px", // 📌 Limite massimo per schermi grandi
    maxHeight: "80vh", // 📌 Evita che il modal sia più grande dello schermo
    overflowY: "auto", // 📌 Permette di scorrere i contenuti lunghi
    boxShadow: "0px 4px 10px rgba(0,0,0,0.3)",
    position: "relative",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #ccc",
    paddingBottom: "10px",
    marginBottom: "10px",
  },
  closeButton: {
    background: "none",
    border: "none",
    fontSize: "20px",
    cursor: "pointer",
    color: "#333",
  },
  content: {
    maxHeight: "60vh", // 📌 Altezza massima del contenuto prima di mostrare lo scroll
    overflowY: "auto", // 📌 Scroll verticale se il contenuto è lungo
    padding: "10px",
  },
  image: {
    maxWidth: "100%",
    height: "auto",
    marginTop: "10px",
  }
};

export default ModalAlbero;
