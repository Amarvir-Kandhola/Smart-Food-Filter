import React, { useState } from 'react';
import Chatbot from 'react-chatbot-kit';
import 'react-chatbot-kit/build/main.css';
import './Chatbot.css';

import chatbotConfig from './chatbotConfig';
import MessageParser from './MessageParser';
import ActionProvider from './ActionProvider';

const ChatbotWidget = () => {
  // State to control chatbot visibility (hidden by default)
  const [showBot, setShowBot] = useState(false);

  return (
    // Main container for the chatbot widget
    <div className="chatbot-container">
      {/* Conditionally render chatbot when showBot is true */}
      {showBot && (
        <div className="chatbot-widget">
          {/* Main chatbot component with required props */}
          <Chatbot
           config={chatbotConfig} // Configuration object
           messageParser={MessageParser} // Handles incoming messages
           actionProvider={ActionProvider} // Determines bot responses
          />
        </div>
      )}

      {/* Toggle button to show/hide the chatbot */}
      {/* Uses an emoji as the button content */}
      <button className="chatbot-toggle" onClick={() => setShowBot(prev => !prev)}>
        💬
      </button>
      {/* The above button toggles visibility state */}
    </div>
  );
};

export default ChatbotWidget;
