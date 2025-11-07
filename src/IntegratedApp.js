// IntegratedApp.js
import React, { useState } from 'react';
import ChatBot from './ChatBot'; // ChatBot.js si trova in src/
import FewShotObjectRecognizer from './components/FewShotObjectRecognizer';

const IntegratedApp = () => {
  // Stato per memorizzare il risultato del riconoscimento
  const [recognizedLabel, setRecognizedLabel] = useState('');

  // Callback che FewShotObjectRecognizer deve chiamare quando riconosce un oggetto
  const handleRecognition = (label) => {
    setRecognizedLabel(label);
  };

  // Definisci l'endpoint del tuo REST API
  const endpoint = 'https://francescor65.sg-host.com/wp-json/my-openai-chatbot/v1/chat/';


  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Il componente per il riconoscimento immagini */}
      <FewShotObjectRecognizer onRecognize={handleRecognition} />
      {/* Il componente ChatBot, al quale passiamo l'endpoint e il valore riconosciuto */}
      <ChatBot endpoint={endpoint} recognizedLabel={recognizedLabel} />
    </div>
  );
};

export default IntegratedApp;
