import React, { useEffect, useRef } from 'react';

const ModalComponent = ({ isOpen, onClose }) => {
  const modalRef = useRef(null);

  useEffect(() => {
    if (isOpen && modalRef.current) {
      const audios = modalRef.current.querySelectorAll('audio');
      audios.forEach(audio => {
        audio.load();
      });
    }
  }, [isOpen]);

  return (
    isOpen && (
      <div className="modal" ref={modalRef}>
        <div className="modal-content">
          <span className="close" onClick={onClose}>&times;</span>
          <h2>Piano terra</h2>
          <div className="accordion" id="accordionExample">
            <div className="card">
              <div className="card-header" id="headingOne">
                <h2 className="mb-0">
                  <button className="btn btn-link" type="button" data-toggle="collapse" data-target="#collapseOne" aria-expanded="true" aria-controls="collapseOne">
                    La dimora degli avi
                  </button>
                </h2>
              </div>

              <div id="collapseOne" className="collapse show" aria-labelledby="headingOne" data-parent="#accordionExample">
                <div className="card-body">
                  <audio controls>
                    <source src="path_to_audio_file.mp3" type="audio/mp3" />
                    Il tuo browser non supporta l'elemento audio.
                  </audio>
                  <p>Descrizione della dimora degli avi...</p>
                </div>
              </div>
            </div>
            {/* Aggiungi altri item dell'accordion qui */}
          </div>
        </div>
      </div>
    )
  );
};

export default ModalComponent;
