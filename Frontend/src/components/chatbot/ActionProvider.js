import client from '../../api/client';

const TYPING_FRAMES = ['Typing', 'Typing.', 'Typing..', 'Typing...'];
// react-chatbot-kit rewrites a new bot message 750 ms after creating it; answering sooner gets overwritten
const MIN_REPLY_DELAY_MS = 800;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class ActionProvider {
  constructor(createChatBotMessage, setStateFunc) {
    this.createChatBotMessage = createChatBotMessage;
    this.setState = setStateFunc;
  }

  replaceMessage(id, message) {
    this.setState((prev) => ({
      ...prev,
      messages: prev.messages.map((msg) => (msg.id === id ? { ...msg, message } : msg)),
    }));
  }

  async handleUserMessage(message) {
    const placeholder = this.createChatBotMessage(TYPING_FRAMES[0]);
    this.setState((prev) => ({ ...prev, messages: [...prev.messages, placeholder] }));

    // Animate the placeholder while the local model generates an answer
    let frame = 0;
    const timer = setInterval(() => {
      frame = (frame + 1) % TYPING_FRAMES.length;
      this.replaceMessage(placeholder.id, TYPING_FRAMES[frame]);
    }, 500);

    const minimumDelay = sleep(MIN_REPLY_DELAY_MS);
    let reply;
    try {
      const { data } = await client.post('/chatbot/ask', { message }, { timeout: 0 });
      reply = data.response;
    } catch (error) {
      reply = `Sorry, I can't answer right now. ${error.message}`;
    }
    await minimumDelay;
    clearInterval(timer);
    this.replaceMessage(placeholder.id, reply);
  }
}

export default ActionProvider;
