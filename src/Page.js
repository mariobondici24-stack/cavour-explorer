import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Page = ({ selectedPage }) => {
  const [pageContent, setPageContent] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    // Verifica che selectedPage sia un oggetto non nullo e che abbia una proprietà "id" di tipo numero.
    if (
      selectedPage !== null &&
      typeof selectedPage === 'object' &&
      typeof selectedPage.id === 'number'
    ) {
      axios
        .get(`https://mysite.local/wp-json/wp/v2/pages/${selectedPage.id}`)
        .then((response) => {
          const pageData = response.data;
          setPageContent(pageData.content.rendered);
        })
        .catch((error) => {
          console.error('Errore nella richiesta del contenuto della pagina:', error);

          if (error.response) {
            // Dettagli della risposta HTTP
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
            console.error('Headers:', error.response.headers);
          } else if (error.request) {
            // Nessuna risposta dalla richiesta
            console.error('Richiesta:', error.request);
          } else {
            // Errore durante la configurazione della richiesta
            console.error('Errore:', error.message);
          }

          setError(error);
        });
    } else {
      console.error('selectedPage non è un oggetto valido o non ha una proprietà "id" di tipo numero.');
    }
  }, [selectedPage]);

  if (error) {
    return (
      <div className="page-error">
        Si è verificato un errore nel caricamento della pagina. Si prega di riprovare più tardi.
      </div>
    );
  }

  return (
    <div className="page-content">
      {/* Inserisci il contenuto HTML della pagina */}
      <div dangerouslySetInnerHTML={{ __html: pageContent }} />
    </div>
  );
};

export default Page;
