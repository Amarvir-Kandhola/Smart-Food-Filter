import { createChatBotMessage } from 'react-chatbot-kit';

const chatbotConfig = {
  botName: "SmartFoodBot",
  initialMessages: [createChatBotMessage("Hi there! Ask me anything about using Smart Food Filter.")],
  customStyles: {
    botMessageBox: {
      backgroundColor: "#66ff66",
    },
    botMessageText: {
      color: "#000000",
    },
    chatButton: {
      backgroundColor: "#66ff66",
    },
  }
};

export default chatbotConfig;