import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Sparkles } from 'lucide-react';
import api from '../services/api';
import TweetCard from '../components/tweets/TweetCard';
import { TweetSkeleton } from '../components/common/LoadingSkeleton';

const Bookmarks = () => {
  // Fetch bookmarked tweets
  const { data: bookmarksList, isLoading, isError } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const response = await api.get('/tweets/bookmarks/');
      return response.data.results || response.data;
    },
  });

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left">
      {/* Sticky Header */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800 p-4">
        <h1 className="font-extrabold text-xl text-zinc-100">Bookmarks</h1>
        <span className="text-zinc-500 text-xs font-semibold">Saved posts for quick retrieval</span>
      </header>

      {/* Bookmarks List */}
      <div className="flex flex-col">
        {isLoading ? (
          <div>
            {[...Array(3)].map((_, i) => (
              <TweetSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-zinc-500 text-sm font-semibold">
            Failed to load bookmarks. Check your connection.
          </div>
        ) : bookmarksList && bookmarksList.length > 0 ? (
          bookmarksList.map((tweet) => (
            <TweetCard key={tweet.id} tweet={tweet} />
          ))
        ) : (
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center gap-2">
            <Bookmark className="w-12 h-12 text-zinc-700 animate-bounce" />
            <div className="flex flex-col gap-1 mt-2">
              <span className="font-bold text-lg text-zinc-300">Save posts for later</span>
              <span className="text-xs max-w-xs leading-relaxed">
                Don’t let the good ones fly away! Click the bookmark icon on any post to save it here. Only you can view your bookmarks.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Bookmarks;
