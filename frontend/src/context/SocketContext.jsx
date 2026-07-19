import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import toast from 'react-hot-toast';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [notificationSocket, setNotificationSocket] = useState(null);
  const [chatSocket, setChatSocket] = useState(null);
  const [newNotificationCount, setNewNotificationCount] = useState(0);

  // Set up notifications WebSocket on login
  useEffect(() => {
    if (!user) {
      if (notificationSocket) {
        notificationSocket.close();
        setNotificationSocket(null);
      }
      return;
    }

    const token = localStorage.getItem('access_token');
    const wsProtocol = import.meta.env.VITE_WS_PROTOCOL || (window.location.protocol === 'https:' ? 'wss:' : 'ws:');
    const wsHost = import.meta.env.VITE_WS_BASE_URL || window.location.host;
    const wsUrl = `${wsProtocol}//${wsHost}/ws/notifications/?token=${token}`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('Notification WebSocket connected');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      const sender = data.sender_detail?.username || 'Someone';
      let messageText = '';
      if (data.notification_type === 'LIKE') {
        messageText = `@${sender} liked your tweet`;
      } else if (data.notification_type === 'REPLY') {
        messageText = `@${sender} replied to your tweet`;
      } else if (data.notification_type === 'FOLLOW') {
        messageText = `@${sender} followed you`;
      } else if (data.notification_type === 'RETWEET') {
        messageText = `@${sender} retweeted your post`;
      } else if (data.notification_type === 'QUOTE') {
        messageText = `@${sender} quoted your post`;
      } else if (data.notification_type === 'MENTION') {
        messageText = `@${sender} mentioned you in a tweet`;
      }

      if (messageText) {
        toast(messageText, {
          icon: '🔔',
          style: {
            background: '#18181b',
            color: '#f4f4f5',
            border: '1px solid rgba(255,255,255,0.08)',
          },
        });
        setNewNotificationCount((prev) => prev + 1);
      }
    };

    ws.onclose = () => {
      console.log('Notification WebSocket disconnected');
    };

    setNotificationSocket(ws);

    return () => {
      ws.close();
    };
  }, [user]);

  // Joins a dynamic chat room
  const joinChat = (conversationId, onMessageCallback, onTypingCallback, onReadReceiptCallback) => {
    if (chatSocket) {
      chatSocket.close();
    }

    const token = localStorage.getItem('access_token');
    const wsProtocol = import.meta.env.VITE_WS_PROTOCOL || (window.location.protocol === 'https:' ? 'wss:' : 'ws:');
    const wsHost = import.meta.env.VITE_WS_BASE_URL || window.location.host;
    const wsUrl = `${wsProtocol}//${wsHost}/ws/chat/${conversationId}/?token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log(`Chat WebSocket connected to: ${conversationId}`);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'message' && onMessageCallback) {
        onMessageCallback(data.message);
      } else if (data.type === 'typing' && onTypingCallback) {
        onTypingCallback(data.username, data.typing);
      } else if (data.type === 'read_receipt' && onReadReceiptCallback) {
        onReadReceiptCallback(data.username, data.message_ids);
      }
    };

    ws.onclose = () => {
      console.log(`Chat WebSocket disconnected from: ${conversationId}`);
    };

    setChatSocket(ws);
    return ws;
  };

  const leaveChat = () => {
    if (chatSocket) {
      chatSocket.close();
      setChatSocket(null);
    }
  };

  return (
    <SocketContext.Provider
      value={{
        notificationSocket,
        chatSocket,
        newNotificationCount,
        setNewNotificationCount,
        joinChat,
        leaveChat,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
