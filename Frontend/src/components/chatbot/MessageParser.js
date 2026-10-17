// MessageParser class handles parsing of user messages
// and delegates actions to the ActionProvider

class MessageParser {
    // Constructor receives an ActionProvider instance
    // which will handle the bot's responses
    constructor(actionProvider) {
      // Store the ActionProvider reference for later use
      this.actionProvider = actionProvider;
    }
    
    // Main method that gets called when a user sends a message
    // Receives the raw message text as input
    parse(message) {
      // Currently just passes the message directly to the ActionProvider
      this.actionProvider.handleUserMessage(message);
    }
  }
  
  export default MessageParser;
  