import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './ChatBot.css'; // Assicurati di avere un file CSS separato per gli stili

const ChatBot = ({ endpoint, nonce }) => {
  const [userInput, setUserInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const newMessages = [...messages, { sender: 'user', text: userInput }];
    setMessages(newMessages);
    setUserInput('');
    setIsLoading(true);
    setError('');

    try {
      const payload = {
        message: userInput,
        nonce: nonce,
      };

      const res = await axios.post(endpoint, payload);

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
              src={msg.sender === 'user' 
                ? `${process.env.PUBLIC_URL}/images/user-avatar.png` 
                : `${process.env.PUBLIC_URL}/images/cavour.jpg`}
              alt={msg.sender === 'user' ? 'User Avatar' : 'Cavour'}
              className="chatbot-avatar"
            />
            <div className="chatbot-text">{msg.text}</div>
          </div>
        ))}
        {isLoading && (
          <div className="chatbot-message bot">
            <img src={`${process.env.PUBLIC_URL}/images/cavour.jpg`} alt="Cavour" className="chatbot-avatar" />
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
