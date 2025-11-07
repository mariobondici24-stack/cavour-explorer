import React, { useState } from 'react';
import { useBeakFunction } from '@beakjs/react';
import axios from 'axios';
import { TextInput, Button, MessageList, Message } from './BaseUIComponents';

const ChatBot = () => {
  const [userInput, setUserInput] = useState('');
  const [messages, setMessages] = useState([]);

  const handleInputChange = (e) => setUserInput(e.target.value);

  const handleSendMessage = async () => {
    if (userInput.trim()) {
      const newMessages = [...messages, { text: userInput, sender: 'user' }];
      setMessages(newMessages);

      try {
        const response = await axios.post('https://api.openai.com/v1/chat/completions', {
          model: "ft:gpt-3.5-turbo-0125:personal::9Kj1IUOZ",
          messages: [{role: "user", content: userInput}]
        }, {
          headers: {
            'Authorization': `Bearer ${process.env.REACT_APP_OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          }
        });
		
		console.log(process.env.REACT_APP_OPENAI_API_KEY);

        setMessages([...newMessages, { text: response.data.choices[0].message.content, sender: 'bot' }]);
      } catch (error) {
        console.error('Error sending message:', error);
        setMessages([...newMessages, { text: 'Error receiving a response.', sender: 'bot' }]);
      }
      setUserInput('');  // Clear input after sending
    }
  };

  return (
    <div className="chatbot-container">
      {messages.map((msg, index) => (
        <div key={index} className={`message ${msg.sender === 'user' ? 'own' : ''}`}>
          {msg.text}
        </div>
      ))}
      <input
        type="text"
        value={userInput}
        onChange={handleInputChange}
        onKeyDown={event => event.key === 'Enter' && handleSendMessage()}
        placeholder="Scrivi un messaggio..."
      />
      <button onClick={handleSendMessage}>Invia</button>
    </div>
  );
};

export default ChatBot;

