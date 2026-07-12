import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { 
  Heart, MessageCircle, Repeat2, Bookmark, Eye, MoreHorizontal, 
  Trash2, Pin, AlertTriangle, ShieldCheck, CheckSquare, Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import { formatRelativeTime, formatCompactCount } from '../../utils/formatters';
import Modal from '../common/Modal';
import TweetComposer from './TweetComposer';

const TweetCard = ({ tweet, isDetail = false }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showMenu, setShowMenu] = useState(false);
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');

  // Handle click on card body (navigates to detail page)
  const handleCardClick = (e) => {
    // Prevent navigation if clicking interactive buttons
    if (e.target.closest('button') || e.target.closest('a') || e.target.closest('img') || e.target.closest('input')) {
      return;
    }
    navigate(`/tweet/${tweet.id}`);
  };

  // Mutations
  const likeMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/tweets/${tweet.id}/like/`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      queryClient.invalidateQueries({ queryKey: ['tweet-detail', tweet.id] });
    }
  });

  const retweetMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/tweets/${tweet.id}/retweet/`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      toast.success("Retweet updated!");
    }
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/tweets/${tweet.id}/bookmark/`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      toast.success(data.is_bookmarked ? "Bookmarked!" : "Bookmark removed");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/tweets/${tweet.id}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      toast.success("Post deleted.");
      if (isDetail) navigate('/home');
    }
  });

  const pinMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/tweets/${tweet.id}/pin/`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      toast.success(data.is_pinned ? "Post pinned to profile!" : "Post unpinned");
    }
  });

  const voteMutation = useMutation({
    mutationFn: async (choiceId) => {
      const response = await api.post(`/tweets/${tweet.id}/vote/`, { choice_id: choiceId });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      queryClient.invalidateQueries({ queryKey: ['tweet-detail', tweet.id] });
      toast.success("Vote recorded!");
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || "Failed to submit vote.");
    }
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/reports/', {
        tweet: tweet.id,
        reason: reportReason
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Content reported. Thank you for making Antigravity safe.");
      setShowReportModal(false);
      setReportReason('');
    }
  });

  const handleReportSubmit = (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    reportMutation.mutate();
  };

  // Helper to parse content styling for hashtags and mentions
  const renderContent = (text) => {
    if (!text) return null;
    const parts = text.split(/(\s+)/);
    return parts.map((part, i) => {
      if (part.startsWith('#')) {
        return (
          <span 
            key={i} 
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/explore?q=${encodeURIComponent(part)}`);
            }}
            className="text-twitter-blue hover:underline cursor-pointer font-medium"
          >
            {part}
          </span>
        );
      } else if (part.startsWith('@')) {
        return (
          <span 
            key={i} 
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/profile/${part.substring(1)}`);
            }}
            className="text-twitter-blue hover:underline cursor-pointer font-medium"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  // Decide if this is a retweet frame wrapper
  const isRetweetWrapper = tweet.is_retweet && tweet.retweet_of_detail;
  const displayTweet = isRetweetWrapper ? tweet.retweet_of_detail : tweet;

  return (
    <div 
      onClick={handleCardClick}
      className="border-b border-zinc-800 p-4 hover:bg-zinc-900/10 transition-colors duration-200 cursor-pointer select-none relative"
    >
      {/* Retweet Indicator Header */}
      {isRetweetWrapper && (
        <div className="flex items-center gap-2 text-zinc-500 text-xs font-semibold mb-2 ml-9">
          <Repeat2 className="w-3.5 h-3.5" />
          <span>@{tweet.author_profile?.username} reposted</span>
        </div>
      )}

      {/* Pinned Indicator Header */}
      {displayTweet.is_pinned && (
        <div className="flex items-center gap-2 text-zinc-500 text-xs font-semibold mb-2 ml-9">
          <Pin className="w-3.5 h-3.5 fill-zinc-500" />
          <span>Pinned Post</span>
        </div>
      )}

      <div className="flex gap-3">
        {/* Author Avatar */}
        <img 
          src={displayTweet.author_profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
          alt="avatar" 
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/profile/${displayTweet.author_profile?.username}`);
          }}
          className="w-10 h-10 rounded-full object-cover flex-shrink-0 border border-zinc-800 hover:opacity-85 transition-opacity"
        />

        {/* Content Body */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          {/* Header metadata */}
          <div className="flex justify-between items-center relative">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span 
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/profile/${displayTweet.author_profile?.username}`);
                }}
                className="font-bold text-zinc-100 hover:underline text-sm md:text-base cursor-pointer truncate"
              >
                @{displayTweet.author_profile?.username}
              </span>
              
              {displayTweet.author_profile?.is_verified && (
                <ShieldCheck className="w-4 h-4 text-twitter-blue fill-twitter-blue/10" title="Verified Account" />
              )}
              
              <span className="text-zinc-500 text-xs truncate">
                · {formatRelativeTime(displayTweet.created_at)}
              </span>
            </div>

            {/* Menu trigger */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className="p-1 hover:bg-zinc-800/80 rounded-full text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {showMenu && (
                <div className="absolute right-0 top-7 w-44 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl z-20 p-1 flex flex-col">
                  {displayTweet.author === user?.id ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          pinMutation.mutate();
                          setShowMenu(false);
                        }}
                        className="flex items-center gap-2 p-2 hover:bg-zinc-800 text-zinc-300 text-left rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>{displayTweet.is_pinned ? 'Unpin Post' : 'Pin Post'}</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.mutate();
                          setShowMenu(false);
                        }}
                        className="flex items-center gap-2 p-2 hover:bg-zinc-800 text-red-400 text-left rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Post</span>
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowReportModal(true);
                        setShowMenu(false);
                      }}
                      className="flex items-center gap-2 p-2 hover:bg-zinc-800 text-amber-500 text-left rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Report Post</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Text Tweet Content */}
          <div className="text-zinc-200 text-sm md:text-base leading-relaxed break-words whitespace-pre-wrap">
            {renderContent(displayTweet.content)}
          </div>

          {/* Poll Container */}
          {displayTweet.poll && (
            <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3 flex flex-col gap-2.5 mt-1 select-none">
              <span className="text-zinc-400 text-xs font-bold flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-twitter-blue" />
                {displayTweet.poll.question}
              </span>
              
              <div className="flex flex-col gap-2">
                {displayTweet.poll.choices.map((choice) => {
                  const total = displayTweet.poll.total_votes || 1;
                  const percent = Math.round((choice.votes_count / total) * 100);
                  const isUserVote = displayTweet.poll.user_vote_choice_id === choice.id;

                  return (
                    <div key={choice.id} className="relative">
                      {displayTweet.poll.has_voted ? (
                        /* Results bar view */
                        <div className="flex items-center justify-between border border-zinc-800 rounded-lg p-2.5 overflow-hidden text-xs md:text-sm font-medium">
                          {/* Percent background scale filler */}
                          <div 
                            className={`absolute left-0 top-0 bottom-0 ${isUserVote ? 'bg-twitter-blue/20' : 'bg-zinc-800/40'} z-0`}
                            style={{ width: `${percent}%` }}
                          />
                          <span className="z-10 flex items-center gap-1">
                            {choice.text}
                            {isUserVote && <span className="text-twitter-blue text-xs">(Your vote)</span>}
                          </span>
                          <span className="z-10 font-bold">{percent}%</span>
                        </div>
                      ) : (
                        /* Clickable choices buttons view */
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            voteMutation.mutate(choice.id);
                          }}
                          className="w-full text-left bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 hover:border-twitter-blue/40 p-2.5 rounded-lg text-xs md:text-sm text-zinc-300 font-semibold transition-colors cursor-pointer"
                        >
                          {choice.text}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              
              <span className="text-zinc-500 text-[10px]">
                {displayTweet.poll.total_votes} votes · {new Date(displayTweet.poll.expires_at) < new Date() ? 'Final results' : 'Active poll'}
              </span>
            </div>
          )}

          {/* Media Attachments grid */}
          {displayTweet.media && displayTweet.media.length > 0 && (
            <div className={`grid gap-2 overflow-hidden rounded-2xl border border-zinc-800 mt-2 ${displayTweet.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {displayTweet.media.map((m) => (
                <div key={m.id} className="aspect-video relative bg-zinc-950 overflow-hidden">
                  {m.media_type === 'VIDEO' ? (
                    <video src={m.file} className="w-full h-full object-cover" controls onClick={(e) => e.stopPropagation()} />
                  ) : (
                    <img 
                      src={m.file} 
                      alt="Tweet attachment" 
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Quote Card nested preview */}
          {displayTweet.quote_detail && (
            <div 
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/tweet/${displayTweet.quote_detail.id}`);
              }}
              className="border border-zinc-800/80 rounded-2xl p-3 hover:bg-zinc-800/10 mt-2 flex flex-col gap-1 transition-colors"
            >
              <div className="flex items-center gap-2">
                <img 
                  src={displayTweet.quote_detail.author_profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                  alt="avatar" 
                  className="w-5 h-5 rounded-full object-cover border border-zinc-800"
                />
                <span className="font-bold text-zinc-300 text-xs">@{displayTweet.quote_detail.author_profile?.username}</span>
                <span className="text-zinc-500 text-[10px]">{formatRelativeTime(displayTweet.quote_detail.created_at)}</span>
              </div>
              <p className="text-zinc-400 text-xs md:text-sm truncate leading-snug">{displayTweet.quote_detail.content}</p>
            </div>
          )}

          {/* Action icon counts footer */}
          <div className="flex justify-between items-center text-zinc-500 mt-3 max-w-lg select-none">
            {/* Comment Icon Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowReplyModal(true);
              }}
              className="flex items-center gap-1.5 group text-xs font-semibold hover:text-twitter-blue transition-colors cursor-pointer"
            >
              <div className="p-1.5 rounded-full group-hover:bg-twitter-blue/10 transition-colors">
                <MessageCircle className="w-4 h-4" />
              </div>
              <span>{formatCompactCount(displayTweet.replies_count)}</span>
            </button>

            {/* Retweet Icon Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                retweetMutation.mutate();
              }}
              disabled={retweetMutation.isPending}
              className={`flex items-center gap-1.5 group text-xs font-semibold transition-colors cursor-pointer ${displayTweet.is_retweeted ? 'text-green-500' : 'hover:text-green-500'}`}
            >
              <div className="p-1.5 rounded-full group-hover:bg-green-500/10 transition-colors">
                <Repeat2 className="w-4 h-4" />
              </div>
              <span>{formatCompactCount(displayTweet.retweets_count)}</span>
            </button>

            {/* Like Icon Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                likeMutation.mutate();
              }}
              disabled={likeMutation.isPending}
              className={`flex items-center gap-1.5 group text-xs font-semibold transition-colors cursor-pointer ${displayTweet.is_liked ? 'text-red-500 font-bold' : 'hover:text-red-500'}`}
            >
              <motion.div 
                whileTap={{ scale: 1.35 }}
                className="p-1.5 rounded-full group-hover:bg-red-500/10 transition-colors"
              >
                <Heart className={`w-4 h-4 ${displayTweet.is_liked ? 'fill-red-500 text-red-500' : ''}`} />
              </motion.div>
              <span>{formatCompactCount(displayTweet.likes_count)}</span>
            </button>

            {/* Bookmark Icon Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                bookmarkMutation.mutate();
              }}
              disabled={bookmarkMutation.isPending}
              className={`flex items-center gap-1.5 group text-xs font-semibold transition-colors cursor-pointer ${displayTweet.is_bookmarked ? 'text-twitter-blue' : 'hover:text-twitter-blue'}`}
            >
              <div className="p-1.5 rounded-full group-hover:bg-twitter-blue/10 transition-colors">
                <Bookmark className={`w-4 h-4 ${displayTweet.is_bookmarked ? 'fill-twitter-blue' : ''}`} />
              </div>
              <span>{formatCompactCount(displayTweet.bookmarks_count)}</span>
            </button>

            {/* View Count Icon */}
            <div className="flex items-center gap-1 text-xs text-zinc-500">
              <Eye className="w-3.5 h-3.5" />
              <span>{formatCompactCount(displayTweet.view_count)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reply Modal Composer Overlay */}
      <Modal isOpen={showReplyModal} onClose={() => setShowReplyModal(false)} title="Post your reply">
        {/* Parent Tweet Mini Preview */}
        <div className="flex gap-2.5 pb-4 border-b border-zinc-800/60 mb-4 text-sm">
          <img src={displayTweet.author_profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} className="w-7 h-7 rounded-full object-cover" />
          <div>
            <span className="font-bold text-zinc-300 mr-1.5">@{displayTweet.author_profile?.username}</span>
            <p className="text-zinc-400 mt-1">{displayTweet.content}</p>
          </div>
        </div>
        
        <TweetComposer 
          placeholder="Tweet your reply!" 
          parentId={displayTweet.id} 
          onFinish={() => setShowReplyModal(false)} 
        />
      </Modal>

      {/* Report Modal Box */}
      <Modal isOpen={showReportModal} onClose={() => setShowReportModal(false)} title="Report this Tweet">
        <form onSubmit={handleReportSubmit} className="flex flex-col gap-3 text-sm">
          <label className="text-zinc-400 font-semibold">Please describe the violation:</label>
          <textarea
            required
            rows={3}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="E.g., Harassment, Hate Speech, Spam, Intellectual Property..."
            className="w-full bg-zinc-950 border border-zinc-850 p-2.5 rounded-xl text-zinc-200 outline-none focus:border-twitter-blue"
          />
          <button
            type="submit"
            disabled={reportMutation.isPending}
            className="self-end py-2 px-5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-full transition-all duration-200 cursor-pointer shadow-md shadow-red-900/25"
          >
            {reportMutation.isPending ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default TweetCard;
