import { createChatBotMessage } from 'react-chatbot-kit';

const chatbotConfig = {
  botName: 'SmartFoodBot',
  initialMessages: [createChatBotMessage('Hi there! Ask me anything about using Smart Food Filter.')],
  customStyles: {
    botMessageBox: { backgroundColor: '#2e7d32' },
    chatButton: { backgroundColor: '#2e7d32' },
  },
};

export default chatbotConfig;
