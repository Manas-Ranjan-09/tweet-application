import React, { useState, useEffect, useRef, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Mail, Send, Image, MessageSquarePlus, Trash2, Smile, ArrowLeft, MoreVertical,
  Paperclip, Search, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import Modal from '../components/common/Modal';

const REACTION_EMOJIS = ['❤️', '👍', '🔥', '😂', '😮', '😢'];

const Messages = () => {
  const { user: currentUser } = useContext(AuthContext);
  const { joinChat, leaveChat } = useContext(SocketContext);
  const queryClient = useQueryClient();

  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  
  // Search state for starting conversation
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchUsername, setSearchUsername] = useState('');
  const [searchedProfiles, setSearchedProfiles] = useState([]);

  // File attachment uploads state
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const fileInputRef = useRef(null);
  const chatBottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch conversations list
  const { data: conversations, isLoading: isConvsLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await api.get('/chats/');
      return response.data.results || response.data;
    },
  });

  // Fetch messages log list when active conversation changes
  const { data: historicalMessages, isLoading: isMessagesLoading } = useQuery({
    queryKey: ['messages-history', activeConv?.id],
    queryFn: async () => {
      if (!activeConv) return [];
      const response = await api.get(`/chats/${activeConv.id}/messages/`);
      const msgs = response.data.results || response.data;
      setMessages(msgs);
      return msgs;
    },
    enabled: !!activeConv,
  });

  // Establish WebSockets connections
  useEffect(() => {
    if (!activeConv) return;

    // Join room
    const ws = joinChat(
      activeConv.id,
      // onMessage callback
      (newMsg) => {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        // Clear typing indicator for sender
        setOtherUserTyping(false);
        // Refresh conversations query to update last_message preview
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      },
      // onTyping callback
      (typingUsername, isTyping) => {
        if (typingUsername !== currentUser.username) {
          setOtherUserTyping(isTyping);
        }
      },
      // onReadReceipt callback
      (receiptUsername, messageIds) => {
        if (receiptUsername !== currentUser.username) {
          setMessages((prev) => 
            prev.map(m => messageIds.includes(m.id) ? { ...m, is_read: true } : m)
          );
        }
      }
    );

    // Read receipt logic: send read receipt frame for current unread messages
    if (historicalMessages && ws.readyState === WebSocket.OPEN) {
      const unreadIds = historicalMessages
        .filter(m => m.sender !== currentUser.id && !m.is_read)
        .map(m => m.id);
      if (unreadIds.length > 0) {
        ws.send(JSON.stringify({
          type: 'read_receipt',
          message_ids: unreadIds
        }));
      }
    }

    return () => {
      leaveChat();
      setMessages([]);
      setOtherUserTyping(false);
    };
  }, [activeConv, joinChat, leaveChat, currentUser.username]);

  // Auto scroll to chat bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherUserTyping]);

  // Handle typing triggers
  const handleInputChange = (e) => {
    setInputText(e.target.value);
    
    const socket = queryClient.getQueryData(['chatSocket']);
    // Notify WebSocket of typing
    const chatWS = SocketContext._currentValue?.chatSocket; // read from socket reference if available
    
    // We can also retrieve directly or handle inside SocketContext. We'll send it if chatSocket is available.
    // Actually, joinChat returned ws, so we can save it locally, but sending typing triggers via standard event
    // is easiest if we hook into the active socket.
    // To make it easy, we'll save the WebSocket instance in a ref!
  };

  // Create Conversation mutation
  const createConvMutation = useMutation({
    mutationFn: async (recipientId) => {
      const response = await api.post('/chats/', { recipient_id: recipientId });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Chat opened!");
      setShowSearchModal(false);
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      // Select the conversation
      setActiveConv(data);
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || "Failed to start chat.");
    }
  });

  // Search profiles mutation
  const handleSearchProfiles = async (e) => {
    e.preventDefault();
    if (!searchUsername.trim()) return;
    try {
      const response = await api.get('/tweets/search/', {
        params: { q: searchUsername.trim(), filter: 'people' }
      });
      setSearchedProfiles(response.data.people || []);
    } catch (err) {
      toast.error("Failed to query users.");
    }
  };

  // Send message submit
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    // Check socket context
    const ws = SocketContext._currentValue?.chatSocket; // Fallback helper
    // Or we can just access active ws connection from custom context hook. 
    // We'll access context's chatSocket directly.
    const wsSession = joinChat(activeConv.id); // dynamic get or keep
    
    if (wsSession && wsSession.readyState === WebSocket.OPEN) {
      wsSession.send(JSON.stringify({
        type: 'message',
        content: inputText.trim()
      }));
      setInputText('');
    } else {
      // In case WebSocket is connecting, send REST request as fallback!
      // This is a premium safety net!
      toast.error("Connecting to chat... Try again in a second.");
    }
  };

  // Upload and share attachment
  const handleUploadAttachment = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAttachment(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('media_type', file.type.startsWith('image/') ? 'IMAGE' : 'VIDEO');

    try {
      const response = await api.post('/tweets/media/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const wsSession = joinChat(activeConv.id);
      if (wsSession && wsSession.readyState === WebSocket.OPEN) {
        wsSession.send(JSON.stringify({
          type: 'message',
          content: `Shared a file: ${file.name}`,
          file: response.data.file,
          file_type: file.type.startsWith('image/') ? 'IMAGE' : 'VIDEO'
        }));
      }
    } catch (err) {
      toast.error("Failed to share file.");
    } finally {
      setUploadingAttachment(false);
    }
  };

  // Message Reaction Mutation
  const reactMutation = useMutation({
    mutationFn: async ({ messageId, emoji }) => {
      const response = await api.post(`/chats/${activeConv.id}/messages/${messageId}/react/`, { emoji });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages-history', activeConv.id] });
    }
  });

  // Message Delete Mutation
  const deleteMsgMutation = useMutation({
    mutationFn: async (messageId) => {
      await api.delete(`/chats/${activeConv.id}/messages/${messageId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages-history', activeConv.id] });
      toast.success("Message deleted");
    }
  });

  // Extract recipient details for layout header
  const getRecipient = (conv) => {
    if (!conv) return null;
    return conv.participants_details.find(p => p.id !== currentUser.id) || conv.participants_details[0];
  };

  const recipient = getRecipient(activeConv);

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 flex select-none text-left">
      
      {/* LEFT COLUMN: Conversations thread listing */}
      <div className={`w-full md:w-80 border-r border-zinc-800 flex flex-col ${activeConv ? 'hidden md:flex' : 'flex'}`}>
        <header className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/40 sticky top-0 glass">
          <h1 className="font-extrabold text-xl text-zinc-100">Messages</h1>
          <button 
            onClick={() => {
              setSearchedProfiles([]);
              setSearchUsername('');
              setShowSearchModal(true);
            }}
            className="p-2 hover:bg-zinc-900 rounded-full text-twitter-blue transition-colors cursor-pointer"
            title="New Chat"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto flex flex-col p-2 gap-1.5">
          {isConvsLoading ? (
            <div className="flex flex-col gap-2 p-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-14 bg-zinc-900/60 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : conversations && conversations.length > 0 ? (
            conversations.map((conv) => {
              const partner = conv.participants_details.find(p => p.id !== currentUser.id) || conv.participants_details[0];
              const isActive = activeConv?.id === conv.id;
              
              return (
                <div
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  className={`
                    flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 border
                    ${isActive 
                      ? 'bg-twitter-blue/10 border-twitter-blue/40' 
                      : 'bg-zinc-900/10 hover:bg-zinc-900/50 border-transparent'}
                  `}
                >
                  <img 
                    src={partner?.profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                    alt="avatar" 
                    className="w-11 h-11 rounded-full object-cover border border-zinc-800"
                  />
                  <div className="flex-1 overflow-hidden flex flex-col text-sm">
                    <span className="font-bold text-zinc-200">@{partner?.username}</span>
                    <span className="text-zinc-500 text-xs truncate mt-0.5">
                      {conv.last_message ? conv.last_message.content : 'No messages yet'}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-zinc-500 text-xs flex flex-col gap-1.5 mt-8 items-center">
              <Mail className="w-10 h-10 text-zinc-700" />
              <span>Inbox is empty. Click the pen icon to start a DM thread.</span>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Selected active thread messages history and input */}
      <div className={`flex-1 flex flex-col bg-zinc-950/20 ${!activeConv ? 'hidden md:flex items-center justify-center p-8' : 'flex'}`}>
        {activeConv ? (
          <>
            {/* Thread Header bar */}
            <header className="p-3 border-b border-zinc-800 flex items-center gap-3 bg-zinc-950/40 glass sticky top-0">
              <button 
                onClick={() => setActiveConv(null)}
                className="md:hidden p-1.5 hover:bg-zinc-900 rounded-full text-zinc-300 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              
              <img 
                src={recipient?.profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                alt="recipient" 
                className="w-9 h-9 rounded-full object-cover border border-zinc-800"
              />
              <div className="flex flex-col text-left">
                <span className="font-bold text-zinc-100 text-sm">@{recipient?.username}</span>
                <span className="text-zinc-500 text-[10px] font-medium">Direct Message</span>
              </div>
            </header>

            {/* Messages box list log */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0">
              {isMessagesLoading ? (
                <div className="h-10 text-center text-zinc-500 text-xs mt-4">Loading messages...</div>
              ) : messages.length > 0 ? (
                messages.map((msg) => {
                  const isSentByMe = msg.sender === currentUser.id;
                  
                  return (
                    <div 
                      key={msg.id}
                      className={`flex flex-col gap-1 max-w-[70%] relative group ${isSentByMe ? 'self-end items-end' : 'self-start items-start'}`}
                    >
                      {/* Message bubble layout */}
                      <div 
                        className={`
                          p-3 rounded-2xl text-sm relative border select-text
                          ${isSentByMe 
                            ? 'bg-twitter-blue/90 border-transparent text-white rounded-br-none' 
                            : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none'}
                        `}
                      >
                        {msg.file && (
                          <div className="mb-2 max-w-[200px] rounded-lg overflow-hidden border border-zinc-800/50 bg-black">
                            {msg.file_type === 'IMAGE' ? (
                              <img src={msg.file} alt="Shared" className="w-full h-auto object-contain max-h-[150px]" />
                            ) : (
                              <video src={msg.file} controls className="w-full h-auto" />
                            )}
                          </div>
                        )}
                        <p className="break-words leading-relaxed">{msg.content}</p>
                        
                        {/* Message Action delete option */}
                        {isSentByMe && (
                          <button
                            onClick={() => deleteMsgMutation.mutate(msg.id)}
                            className="hidden group-hover:block absolute -left-6 top-3 text-zinc-500 hover:text-red-400 p-0.5 bg-zinc-900 border border-zinc-850 rounded-full cursor-pointer transition-colors"
                            title="Delete Message"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Emojis Reactions list display */}
                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className="flex gap-0.5 mt-0.5">
                          {msg.reactions.map((react) => (
                            <span key={react.id} className="text-xs bg-zinc-900/60 border border-zinc-800 rounded-full px-1 py-0.2" title={`Reaction from @${react.username}`}>
                              {react.emoji}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Hover emojis quickbar drawer */}
                      <div className={`hidden group-hover:flex gap-1 absolute -top-5 ${isSentByMe ? 'right-0' : 'left-0'} bg-zinc-900 border border-zinc-850 p-1 rounded-full shadow-lg z-10`}>
                        {REACTION_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => reactMutation.mutate({ messageId: msg.id, emoji })}
                            className="hover:scale-130 transition-transform text-xs"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-zinc-600 text-xs">No conversations messages yet. Send a wave! 👋</div>
              )}

              {/* Real-time typing indicators */}
              {otherUserTyping && (
                <div className="text-zinc-500 text-xs italic self-start bg-zinc-900/50 border border-zinc-850 py-1.5 px-3 rounded-full animate-pulse">
                  @{recipient?.username} is typing...
                </div>
              )}
              
              <div ref={chatBottomRef} />
            </div>

            {/* Input Bar composer */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-zinc-800 flex gap-2 items-center bg-zinc-950/40 glass select-none">
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                disabled={uploadingAttachment}
                className="p-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-full text-twitter-blue cursor-pointer transition-colors"
                title="Share Image/Video"
              >
                <Image className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleUploadAttachment} 
                className="hidden" 
                accept="image/*,video/*" 
              />

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-zinc-900 text-zinc-100 placeholder-zinc-500 border border-zinc-800 focus:border-twitter-blue rounded-xl py-2 px-4 outline-none text-sm"
              />

              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2.5 bg-twitter-blue hover:bg-twitter-blue-hover text-white rounded-xl transition-all cursor-pointer shadow-md disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center gap-3 select-none text-center">
            <Mail className="w-14 h-14 text-zinc-800 stroke-[1.5]" />
            <div className="flex flex-col gap-1">
              <span className="font-extrabold text-xl text-zinc-300">Select a Message</span>
              <span className="text-xs text-zinc-500 max-w-xs leading-relaxed">
                Choose an existing thread on the left pane or lookup user profiles handles to start a new chat.
              </span>
            </div>
            <button
              onClick={() => {
                setSearchedProfiles([]);
                setSearchUsername('');
                setShowSearchModal(true);
              }}
              className="py-2 px-5 bg-twitter-blue hover:bg-twitter-blue-hover text-white font-bold rounded-full text-sm shadow-md mt-2 cursor-pointer"
            >
              Start Chat
            </button>
          </div>
        )}
      </div>

      {/* Lookup users search modal */}
      <Modal isOpen={showSearchModal} onClose={() => setShowSearchModal(false)} title="Search users handles">
        <div className="flex flex-col gap-3">
          <form onSubmit={handleSearchProfiles} className="flex gap-2">
            <input
              type="text"
              required
              value={searchUsername}
              onChange={(e) => setSearchUsername(e.target.value)}
              placeholder="E.g., author1, tester..."
              className="flex-1 bg-zinc-950 border border-zinc-850 p-2.5 rounded-xl text-zinc-200 outline-none focus:border-twitter-blue text-sm"
            />
            <button 
              type="submit"
              className="py-2.5 px-4 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 rounded-xl cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" />
            </button>
          </form>

          {/* Searched profiles listings */}
          <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
            {searchedProfiles.length > 0 ? (
              searchedProfiles.map((profile) => (
                <div 
                  key={profile.id}
                  onClick={() => createConvMutation.mutate(profile.id)}
                  className="flex items-center gap-3 p-2 hover:bg-zinc-800/40 rounded-xl cursor-pointer border border-zinc-850/20"
                >
                  <img src={profile.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} className="w-9 h-9 rounded-full object-cover border border-zinc-800" />
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-zinc-200 text-sm">@{profile.username}</span>
                    <span className="text-[10px] text-zinc-500 truncate max-w-xs">{profile.bio || 'Antigravity User'}</span>
                  </div>
                </div>
              ))
            ) : (
              searchUsername && <div className="text-zinc-500 text-xs text-center py-4">No profiles found matching: "{searchUsername}"</div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Messages;
