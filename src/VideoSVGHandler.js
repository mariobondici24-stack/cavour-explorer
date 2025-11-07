import React, { useEffect, useState } from "react";

// Mappatura delle stanze con i relativi video
const videoMap = {
	"stanza-M1": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M1-1-1.mp4",
  "stanza-M2": "",
  "stanza-M3": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M3-16-9.mp4",
  "stanza-M4": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/Sequenza-01.mp4",	
  "stanza-M5": "",
  "stanza-M6": "",
  "stanza-M7": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M07.mp4",
  "stanza-M8": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M08rev2.mp4",
  "stanza-ST13": "",
  "stanza-M9": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M09_16092019.mp4",
  "stanza-M10": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/Mm10-Export-1.mp4",
  "stanza-M11": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/Mm11-12-Compo-1.mp4",
  "stanza-M13": "",	
  "stanza-M15": "https://francescor65.sg-host.com/wp-content/uploads/2025/05/M15-1-P.mp4",
  "stanza-M16": "https://francescor65.sg-host.com/wp-content/uploads/2025/01/M16.mp4",
  "stanza-M17": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M17-1-1.mp4",
  "stanza-M14": "https://francescor65.sg-host.com/wp-content/uploads/2025/01/M14.mp4",
  "stanza-M18": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M18-1-1.mp4",
  "stanza-M19": "",
  "stanza-M20": "",
  "stanza-M21": "https://francescor65.sg-host.com/wp-content/uploads/2025/04/M21-1-1.mp4",
};

const VideoSVGHandler = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [videoSrc, setVideoSrc] = useState("");

  useEffect(() => {
    const openModal = (event) => {
      const clickedId = event.currentTarget.id;
      if (videoMap[clickedId]) {
        setVideoSrc(videoMap[clickedId]);
        setIsOpen(true);
      }
    };

    // Aggiunge gli eventi di click/mousedown a tutte le stanze mappate
    Object.keys(videoMap).forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.style.cursor = "pointer";
        element.style.pointerEvents = "bounding-box"; // Migliora l'area cliccabile
        element.addEventListener("mousedown", openModal);
        element.addEventListener("click", openModal);
      }
    });

    return () => {
      // Rimuove gli event listener quando il componente si smonta
      Object.keys(videoMap).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
          element.removeEventListener("mousedown", openModal);
          element.removeEventListener("click", openModal);
        }
      });
    };
  }, []);

  return (
    <>
      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              position: "relative",
              backgroundColor: "#fff",
              padding: "20px",
              borderRadius: "8px",
              maxWidth: "90vw",
              maxHeight: "90vh",
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Tasto di chiusura con area più ampia e migliore sensibilità */}
            <div
              onClick={() => setIsOpen(false)}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                width: "50px",
                height: "50px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1001,
              }}
            >
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: "red",
                  color: "white",
                  border: "none",
                  borderRadius: "50%",
                  width: "40px",
                  height: "40px",
                  fontSize: "20px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "background 0.2s ease",
                }}
                onMouseEnter={(e) => (e.target.style.background = "darkred")}
                onMouseLeave={(e) => (e.target.style.background = "red")}
              >
                ✖
              </button>
            </div>

            {/* Video adattivo per qualsiasi risoluzione */}
            <video
              style={{
                width: "100%",
                maxWidth: "90vw",
                maxHeight: "80vh",
                borderRadius: "8px",
              }}
              controls
              playsInline
            >
              <source src={videoSrc} type="video/mp4" />
              Il tuo browser non supporta il tag video.
            </video>
          </div>
        </div>
      )}
    </>
  );
};

export default VideoSVGHandler;
