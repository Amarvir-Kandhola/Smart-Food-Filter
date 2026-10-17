import { useState } from 'react';
import { Box, Fab, Paper, Tooltip, Zoom } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import Chatbot from 'react-chatbot-kit';
import 'react-chatbot-kit/build/main.css';
import './Chatbot.css';
import chatbotConfig from './chatbotConfig';
import MessageParser from './MessageParser';
import ActionProvider from './ActionProvider';

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ position: 'fixed', bottom: 20, right: 20, zIndex: (t) => t.zIndex.speedDial, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1.5 }}>
      <Zoom in={open} unmountOnExit>
        <Paper elevation={8} className="chatbot-widget" sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <Chatbot
            config={chatbotConfig}
            messageParser={MessageParser}
            actionProvider={ActionProvider}
            headerText="SmartFoodBot"
            placeholderText="Ask about the site…"
          />
        </Paper>
      </Zoom>
      <Tooltip title={open ? 'Close chat' : 'Ask SmartFoodBot'} placement="left">
        <Fab color="primary" onClick={() => setOpen((prev) => !prev)} aria-label={open ? 'Close chat' : 'Open chat'}>
          {open ? <CloseIcon /> : <ChatIcon />}
        </Fab>
      </Tooltip>
    </Box>
  );
}
