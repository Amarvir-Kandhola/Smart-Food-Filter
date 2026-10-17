// Every message goes straight to the backend chatbot
class MessageParser {
  constructor(actionProvider) {
    this.actionProvider = actionProvider;
  }

  parse(message) {
    if (message.trim()) this.actionProvider.handleUserMessage(message.trim());
  }
}

export default MessageParser;
