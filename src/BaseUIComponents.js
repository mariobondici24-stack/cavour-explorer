import React from 'react';

export const TextInput = ({ value, onChange, onEnterPress, placeholder }) => (
  <input
    type="text"
    value={value}
    onChange={onChange}
    onKeyPress={event => {
      if (event.key === 'Enter') {
        onEnterPress();
      }
    }}
    placeholder={placeholder}
    className="text-input"
  />
);

export const Button = ({ onClick, children }) => (
  <button onClick={onClick} className="button">
    {children}
  </button>
);

export const MessageList = ({ children }) => (
  <div className="message-list">
    {children}
  </div>
);

export const Message = ({ isOwn, children }) => (
  <div className={`message ${isOwn ? 'own' : ''}`}>
    {children}
  </div>
);
