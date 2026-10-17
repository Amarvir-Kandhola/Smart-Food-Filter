import axios from 'axios';

class ActionProvider {
  constructor(createChatBotMessage, setStateFunc) {
    this.createChatBotMessage = createChatBotMessage;
    this.setState = setStateFunc;
  }

  async handleUserMessage(message) {
    const loadingFrames = ["Typing", "Typing.", "Typing..", "Typing..."];
    let frameIndex = 0;

    // Initial loading message
    const loadingMessage = this.createChatBotMessage(loadingFrames[frameIndex], {
      withAvatar: true,
    });

    const messageId = Math.random().toString(); // Unique identifier for tracking
    this.setState(prev => ({
      ...prev,
      messages: [...prev.messages, { ...loadingMessage, id: messageId }],
    }));

    // Animate the loading text every 500ms
    const intervalId = setInterval(() => {
      frameIndex = (frameIndex + 1) % loadingFrames.length;

      this.setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg =>
          msg.id === messageId ? { ...msg, message: loadingFrames[frameIndex] } : msg
        ),
      }));
    }, 500);

    try {
      const response = await axios.post('http://localhost:8000/api/v1/chatbot/ask', {
        message: message,
      });

      clearInterval(intervalId); // Stop animation

      // Replace loading message with real response
      this.setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg =>
          msg.id === messageId
            ? { ...msg, message: response.data.response, loading: false }
            : msg
        ),
      }));
    } catch (error) {
      clearInterval(intervalId); // Stop animation

      this.setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg =>
          msg.id === messageId
            ? { ...msg, message: "Sorry, something went wrong. Please try again later.", loading: false }
            : msg
        ),
      }));
    }
  }
}

export default ActionProvider;
