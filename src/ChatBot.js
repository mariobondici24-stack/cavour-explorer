// ChatBot.js
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './ChatBot.css';

const ChatBot = ({ endpoint, recognizedLabel }) => {
  const [userInput, setUserInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  // Stato per memorizzare l'ultimo recognizedLabel inviato (normalizzato)
  const [lastSentLabel, setLastSentLabel] = useState('');
  // Stato per memorizzare l'ultimo timestamp di invio (in millisecondi)
  const [lastAutoSendTime, setLastAutoSendTime] = useState(0);
  const COOLDOWN_MS = 5000; // Intervallo minimo di 5 secondi tra invii

  /**
   * Funzione per inviare automaticamente un messaggio basato sul riconoscimento.
   * @param {string} promptMessage - Il messaggio da inviare.
   * @param {string} normLabel - Il valore normalizzato di recognizedLabel.
   */
  const autoSendMessage = async (promptMessage, normLabel) => {
    if (!promptMessage || promptMessage.trim() === '') return;

    // Aggiungi il messaggio dell'utente (automatico) alla chat
    setMessages(prev => [...prev, { sender: 'user', text: promptMessage }]);
    setIsLoading(true);
    setError('');

    try {
      const payload = { message: promptMessage };
      const res = await axios.post(endpoint, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      console.log("DEBUG autoSendMessage response:", res.data);
      if (res.data && res.data.reply) {
        setMessages(prev => [...prev, { sender: 'bot', text: res.data.reply }]);
      } else {
        setError('Risposta in un formato non previsto. Controlla la console per i dettagli.');
        setMessages(prev => [...prev, { sender: 'bot', text: JSON.stringify(res.data, null, 2) }]);
      }
      // Una volta inviata la richiesta, memorizza il label e l'orario
      setLastSentLabel(normLabel);
      setLastAutoSendTime(Date.now());
    } catch (err) {
      console.error('Errore nella chiamata API:', err);
      setError('Si è verificato un errore durante la comunicazione con il server.');
    }
    setIsLoading(false);
    scrollToBottom();
  };

  /**
   * Funzione per l'invio manuale da parte dell'utente.
   */
  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const newMessages = [...messages, { sender: 'user', text: userInput }];
    setMessages(newMessages);
    setUserInput('');
    setIsLoading(true);
    setError('');

    try {
      const payload = { message: userInput };
      const res = await axios.post(endpoint, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      console.log("DEBUG handleSendMessage response:", res.data);
      if (res.data && res.data.reply) {
        setMessages([...newMessages, { sender: 'bot', text: res.data.reply }]);
      } else {
        setError('Risposta in un formato non previsto. Controlla la console per i dettagli.');
        setMessages([...newMessages, { sender: 'bot', text: JSON.stringify(res.data, null, 2) }]);
      }
    } catch (err) {
      console.error('Errore nella chiamata API:', err);
      setError('Si è verificato un errore durante la comunicazione con il server.');
    }
    setIsLoading(false);
    scrollToBottom();
  };

  /**
   * Effetto per l'invio automatico quando recognizedLabel cambia.
   * Viene inviata una richiesta solo se:
   * - recognizedLabel esiste ed è diverso da "Nessun oggetto riconosciuto".
   * - recognizedLabel contiene "(" (per indicare un match valido, es. "Platano (95%)").
   * - recognizedLabel non contiene tag HTML.
   * - Il valore normalizzato non è già stato inviato negli ultimi COOLDOWN_MS millisecondi.
   */
  useEffect(() => {
    if (
      recognizedLabel &&
      recognizedLabel !== 'Nessun oggetto riconosciuto' &&
      recognizedLabel.includes('(') &&
      !/<\/?[a-z][\s\S]*>/i.test(recognizedLabel)
    ) {
      const normLabel = recognizedLabel.trim().toLowerCase();
      const now = Date.now();
      // Se lo stesso label è già stato inviato ed è passato meno del cooldown, non fare nulla
      if (lastSentLabel === normLabel && (now - lastAutoSendTime) < COOLDOWN_MS) {
        return;
      }
      // Invia il messaggio automatico
      const promptMessage = `Descrivimi questo oggetto: ${recognizedLabel}`;
      autoSendMessage(promptMessage, normLabel);
    } else {
      // Se recognizedLabel diventa invalido, resettare il lastSentLabel
      setLastSentLabel('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recognizedLabel]);

  /**
   * Funzione per far scorrere la chat verso il basso.
   */
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h2>Chatta con Cavour</h2>
      </div>
      <div className="chatbot-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`chatbot-message ${msg.sender}`}>
            <img
              src={
                msg.sender === 'user'
                  ? `${process.env.PUBLIC_URL}/images/user-avatar.png`
                  : `${process.env.PUBLIC_URL}/images/cavour.jpg`
              }
              alt={msg.sender === 'user' ? 'User Avatar' : 'Cavour'}
              className="chatbot-avatar"
            />
            <div className="chatbot-text">{msg.text}</div>
          </div>
        ))}
        {isLoading && (
          <div className="chatbot-message bot">
            <img
              src={`${process.env.PUBLIC_URL}/images/cavour.jpg`}
              alt="Cavour"
              className="chatbot-avatar"
            />
            <div className="chatbot-text">Caricamento...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="chatbot-input">
        <input
          type="text"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="Scrivi un messaggio..."
          disabled={isLoading}
        />
        <button onClick={handleSendMessage} disabled={isLoading || !userInput.trim()}>
          Invia
        </button>
      </div>
      {error && <p className="chatbot-error">{error}</p>}
    </div>
  );
};

export default ChatBot;
