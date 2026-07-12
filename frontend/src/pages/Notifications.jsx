import React, { useEffect, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Heart, MessageCircle, Repeat2, UserPlus, Mail, CheckCheck, Bell, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { SocketContext } from '../context/SocketContext';
import { formatRelativeTime } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

const Notifications = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setNewNotificationCount } = useContext(SocketContext);

  // Clear socket notifications count upon landing
  useEffect(() => {
    setNewNotificationCount(0);
  }, [setNewNotificationCount]);

  // Fetch notifications
  const { data: notificationsList, isLoading, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await api.get('/notifications/');
      return response.data.results || response.data;
    },
  });

  // Mark all read mutation
  const readAllMutation = useMutation({
    mutationFn: async () => {
      await api.post('/notifications/read-all/');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success("All notifications marked as read");
    }
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'LIKE':
        return <Heart className="w-5 h-5 text-red-500 fill-red-500" />;
      case 'REPLY':
        return <MessageCircle className="w-5 h-5 text-twitter-blue" />;
      case 'RETWEET':
      case 'QUOTE':
        return <Repeat2 className="w-5 h-5 text-green-500" />;
      case 'FOLLOW':
        return <UserPlus className="w-5 h-5 text-purple-500" />;
      default:
        return <Bell className="w-5 h-5 text-zinc-500" />;
    }
  };

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left">
      {/* Sticky Header */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800 p-4 flex justify-between items-center">
        <h1 className="font-extrabold text-xl text-zinc-100">Notifications</h1>
        {notificationsList && notificationsList.length > 0 && (
          <button
            onClick={() => readAllMutation.mutate()}
            disabled={readAllMutation.isPending}
            className="flex items-center gap-1.5 py-1.5 px-3.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 font-bold rounded-full text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCheck className="w-4 h-4 text-twitter-blue" />
            <span>Mark all read</span>
          </button>
        )}
      </header>

      {/* Notifications List */}
      <div className="flex flex-col">
        {isLoading ? (
          <div className="flex flex-col gap-3 p-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-zinc-900/60 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : notificationsList && notificationsList.length > 0 ? (
          notificationsList.map((notif) => {
            const sender = notif.sender_detail;
            return (
              <div 
                key={notif.id}
                onClick={() => {
                  if (notif.tweet_detail) {
                    navigate(`/tweet/${notif.tweet_detail.id}`);
                  } else if (sender) {
                    navigate(`/profile/${sender.username}`);
                  }
                }}
                className={`
                  p-4 border-b border-zinc-800/80 hover:bg-zinc-900/10 cursor-pointer flex gap-4 transition-colors relative
                  ${!notif.is_read ? 'bg-twitter-blue/5 border-l-2 border-l-twitter-blue' : ''}
                `}
              >
                {/* Type Icon */}
                <div className="flex-shrink-0 mt-1">
                  {getNotificationIcon(notif.notification_type)}
                </div>

                {/* Body details */}
                <div className="flex-1 flex flex-col gap-1 text-sm text-zinc-300 min-w-0">
                  <div className="flex gap-2 items-center">
                    {sender ? (
                      <img 
                        src={sender.profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                        alt="sender-avatar"
                        className="w-6 h-6 rounded-full object-cover border border-zinc-800"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-800" />
                    )}
                    <span className="font-bold text-zinc-100 hover:underline">
                      @{sender ? sender.username : 'System'}
                    </span>
                    {sender?.profile?.is_verified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-twitter-blue fill-twitter-blue/10" />
                    )}
                    <span className="text-zinc-500 text-xs ml-auto">
                      {formatRelativeTime(notif.created_at)}
                    </span>
                  </div>

                  <p className="mt-1 leading-relaxed break-words">
                    {notif.notification_type === 'LIKE' && 'liked your post'}
                    {notif.notification_type === 'REPLY' && 'replied to your post'}
                    {notif.notification_type === 'RETWEET' && 'reposted your post'}
                    {notif.notification_type === 'QUOTE' && 'quoted your post'}
                    {notif.notification_type === 'FOLLOW' && 'started following you'}
                    {notif.notification_type === 'MENTION' && 'mentioned you in a post'}
                  </p>

                  {/* Tweet preview context */}
                  {notif.tweet_detail && (
                    <p className="text-zinc-500 text-xs truncate italic bg-zinc-950/30 p-2 border border-zinc-850 rounded-lg mt-1 max-w-lg">
                      "{notif.tweet_detail.content}"
                    </p>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center gap-2">
            <span className="font-bold text-lg text-zinc-400">All quiet for now...</span>
            <span className="text-xs max-w-xs leading-relaxed">
              When other users follow you or interact with your posts, you will receive real-time updates here.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
