import React, { useState, useEffect, useRef, useContext } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Image, BarChart2, Smile, Calendar, Trash, Sparkles, Send, X 
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';

const EMOJIS = ['😀', '😂', '😍', '🔥', '👏', '👀', '💯', '🚀', '🎉', '👍', '❤️', '💡', '✨', '🤔', '🙌', '😢'];

const TweetComposer = ({ placeholder = "What's happening?!", parentId = null, onFinish = null }) => {
  const { user } = useContext(AuthContext);
  const [content, setContent] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Media uploads state
  const [mediaFiles, setMediaFiles] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  
  // Poll state
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollChoices, setPollChoices] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState(1440); // 24 hours in minutes
  
  // Schedule state
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');

  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  // Auto-load draft from localStorage on mount (only for main compose, not replies)
  useEffect(() => {
    if (!parentId) {
      const savedDraft = localStorage.getItem('tweet_draft');
      if (savedDraft) {
        setContent(savedDraft);
      }
    }
  }, [parentId]);

  // Auto-save draft on content change
  useEffect(() => {
    if (!parentId) {
      if (content.trim()) {
        localStorage.setItem('tweet_draft', content);
      } else {
        localStorage.removeItem('tweet_draft');
      }
    }
  }, [content, parentId]);

  // File Upload Mutation
  const uploadMediaMutation = useMutation({
    mutationFn: async (formData) => {
      const response = await api.post('/tweets/media/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
  });

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    setUploadingMedia(true);
    const uploadedItems = [...mediaFiles];

    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      
      // Basic type inference
      let mediaType = 'IMAGE';
      if (file.type.startsWith('video/')) {
        mediaType = 'VIDEO';
      } else if (file.type.endsWith('.gif')) {
        mediaType = 'GIF';
      }
      formData.append('media_type', mediaType);

      try {
        const data = await uploadMediaMutation.mutateAsync(formData);
        uploadedItems.push(data);
      } catch (err) {
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    setMediaFiles(uploadedItems);
    setUploadingMedia(false);
  };

  const removeMedia = (id) => {
    setMediaFiles(mediaFiles.filter(item => item.id !== id));
  };

  const handleAddEmoji = (emoji) => {
    setContent(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  const addPollChoice = () => {
    if (pollChoices.length < 4) {
      setPollChoices([...pollChoices, '']);
    }
  };

  const updatePollChoice = (index, value) => {
    const updated = [...pollChoices];
    updated[index] = value;
    setPollChoices(updated);
  };

  const removePollChoice = (index) => {
    if (pollChoices.length > 2) {
      setPollChoices(pollChoices.filter((_, i) => i !== index));
    }
  };

  // Tweet Create Mutation
  const createTweetMutation = useMutation({
    mutationFn: async (tweetData) => {
      const response = await api.post('/tweets/', tweetData);
      return response.data;
    },
    onSuccess: () => {
      toast.success(showScheduler ? 'Tweet scheduled!' : 'Post published!');
      setContent('');
      setMediaFiles([]);
      setShowPoll(false);
      setPollQuestion('');
      setPollChoices(['', '']);
      setShowScheduler(false);
      setScheduledTime('');
      
      if (!parentId) {
        localStorage.removeItem('tweet_draft');
      }

      // Invalidate feed
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      
      if (onFinish) {
        onFinish();
      }
    },
    onError: (err) => {
      const detail = err.response?.data;
      if (typeof detail === 'object') {
        const messages = Object.entries(detail).map(([k, v]) => `${k}: ${v}`).join('\n');
        toast.error(messages);
      } else {
        toast.error("Failed to post tweet.");
      }
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim() && !mediaFiles.length && !showPoll) {
      toast.error('Post content cannot be empty.');
      return;
    }

    const payload = {
      content: content.trim(),
      parent: parentId,
      media_ids: mediaFiles.map(m => m.id),
    };

    if (showPoll && pollQuestion.trim()) {
      payload.poll_question = pollQuestion.trim();
      payload.poll_choices = pollChoices.filter(c => c.trim() !== '');
      payload.poll_duration_mins = pollDuration;
    }

    if (showScheduler && scheduledTime) {
      payload.is_scheduled = true;
      payload.scheduled_time = new Date(scheduledTime).toISOString();
    }

    createTweetMutation.mutate(payload);
  };

  return (
    <div className="border-b border-zinc-800 p-4 bg-zinc-900/30">
      <form onSubmit={handleSubmit} className="flex gap-3">
        {/* User Avatar */}
        <img 
          src={user?.profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
          alt="avatar" 
          className="w-10 h-10 rounded-full object-cover flex-shrink-0 border border-zinc-800"
        />

        {/* Form Body */}
        <div className="flex-1 flex flex-col gap-2">
          {/* Scheduling Alert */}
          {showScheduler && scheduledTime && (
            <div className="text-twitter-blue text-xs font-semibold mb-1 flex items-center gap-1.5 bg-twitter-blue/5 p-2 rounded-lg border border-twitter-blue/20">
              <Calendar className="w-3.5 h-3.5" /> Will publish on: {new Date(scheduledTime).toLocaleString()}
            </div>
          )}

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            maxLength={280}
            rows={parentId ? 2 : 4}
            className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 border-none outline-none resize-none focus:ring-0 text-base md:text-lg"
          />

          {/* Media previews */}
          {mediaFiles.length > 0 && (
            <div className={`grid gap-2 ${mediaFiles.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} mt-2`}>
              {mediaFiles.map((m) => (
                <div key={m.id} className="relative rounded-xl overflow-hidden aspect-video border border-zinc-800">
                  {m.media_type === 'VIDEO' ? (
                    <video src={m.file} className="w-full h-full object-cover" controls />
                  ) : (
                    <img src={m.file} alt="Preview" className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => removeMedia(m.id)}
                    className="absolute top-2 right-2 p-1 bg-black/70 hover:bg-black/90 rounded-full text-zinc-300 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Collapsible Poll Composer */}
          {showPoll && (
            <div className="bg-zinc-950/60 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2 mt-2">
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Ask a question..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-sm text-zinc-200 focus:border-twitter-blue outline-none"
              />
              <div className="flex flex-col gap-2">
                {pollChoices.map((choice, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={choice}
                      onChange={(e) => updatePollChoice(idx, e.target.value)}
                      placeholder={`Choice ${idx + 1}`}
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-300 focus:border-twitter-blue outline-none"
                    />
                    {pollChoices.length > 2 && (
                      <button 
                        type="button" 
                        onClick={() => removePollChoice(idx)}
                        className="text-zinc-500 hover:text-red-400 p-1"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {pollChoices.length < 4 && (
                <button
                  type="button"
                  onClick={addPollChoice}
                  className="text-twitter-blue text-xs font-semibold hover:underline self-start mt-1 cursor-pointer"
                >
                  + Add choice
                </button>
              )}
            </div>
          )}

          {/* Collapsible Date Picker Scheduler */}
          {showScheduler && (
            <div className="bg-zinc-950/60 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2 mt-2">
              <span className="text-zinc-400 text-xs font-semibold">Schedule Publish Date</span>
              <input
                type="datetime-local"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-200 outline-none focus:border-twitter-blue"
              />
            </div>
          )}

          {/* Action Bar Footer */}
          <div className="flex justify-between items-center border-t border-zinc-800/80 pt-3 mt-1">
            <div className="flex items-center gap-1">
              {/* Media Upload Pin */}
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                disabled={uploadingMedia}
                className="p-2 hover:bg-twitter-blue/10 rounded-full text-twitter-blue transition-colors cursor-pointer"
                title="Media"
              >
                <Image className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                multiple 
                accept="image/*,video/*" 
                className="hidden" 
              />

              {/* Poll Toggle */}
              <button
                type="button"
                onClick={() => setShowPoll(!showPoll)}
                className={`p-2 rounded-full transition-colors cursor-pointer ${showPoll ? 'bg-twitter-blue/20 text-twitter-blue' : 'hover:bg-twitter-blue/10 text-twitter-blue'}`}
                title="Poll"
              >
                <BarChart2 className="w-5 h-5" />
              </button>

              {/* Emoji Picker toggle */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-2 hover:bg-twitter-blue/10 rounded-full text-twitter-blue transition-colors cursor-pointer"
                  title="Emoji"
                >
                  <Smile className="w-5 h-5" />
                </button>
                
                {showEmojiPicker && (
                  <div className="absolute top-10 left-0 bg-zinc-900 border border-zinc-850 p-2.5 rounded-xl z-20 shadow-xl grid grid-cols-4 gap-2 w-44">
                    {EMOJIS.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => handleAddEmoji(e)}
                        className="text-xl hover:scale-125 transition-transform"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Scheduler Toggle */}
              <button
                type="button"
                onClick={() => setShowScheduler(!showScheduler)}
                className={`p-2 rounded-full transition-colors cursor-pointer ${showScheduler ? 'bg-twitter-blue/20 text-twitter-blue' : 'hover:bg-twitter-blue/10 text-twitter-blue'}`}
                title="Schedule"
              >
                <Calendar className="w-5 h-5" />
              </button>
            </div>

            {/* Character count & Submit */}
            <div className="flex items-center gap-3">
              <span className={`text-xs ${content.length > 250 ? 'text-red-400 font-bold' : 'text-zinc-500'}`}>
                {280 - content.length}
              </span>
              <button
                type="submit"
                disabled={createTweetMutation.isPending || uploadingMedia}
                className="flex items-center gap-1.5 py-1.5 px-4 bg-twitter-blue hover:bg-twitter-blue-hover text-white font-semibold rounded-full text-sm transition-colors cursor-pointer shadow-md shadow-twitter-blue/10 disabled:opacity-50"
              >
                {createTweetMutation.isPending ? 'Sending...' : (
                  <>
                    <span>{showScheduler ? 'Schedule' : 'Post'}</span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TweetComposer;
