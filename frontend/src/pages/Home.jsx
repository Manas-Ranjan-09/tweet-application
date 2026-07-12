import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import TweetComposer from '../components/tweets/TweetComposer';
import TweetCard from '../components/tweets/TweetCard';
import { TweetSkeleton } from '../components/common/LoadingSkeleton';
import api from '../services/api';

const Home = () => {
  const [activeTab, setActiveTab] = useState('following'); // following or explore
  const [page, setPage] = useState(1);

  // Fetch feed based on active tab
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tweets', activeTab, page],
    queryFn: async () => {
      const endpoint = activeTab === 'following' ? '/tweets/feed/' : '/tweets/explore/';
      const response = await api.get(endpoint, {
        params: {
          limit: 20,
          offset: (page - 1) * 20,
        }
      });
      return response.data;
    },
    refetchOnWindowFocus: false,
  });

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const tweetsList = data?.results || data || [];

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left">
      
      {/* Sticky Tab Header */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800">
        <div className="px-4 py-3">
          <h1 className="font-extrabold text-xl text-zinc-100">Home</h1>
        </div>
        
        {/* Tabs switcher */}
        <div className="flex border-t border-zinc-800/80">
          <button
            onClick={() => handleTabChange('following')}
            className="flex-1 py-3 text-center text-sm font-bold transition-colors hover:bg-zinc-900/40 relative cursor-pointer"
          >
            <span className={activeTab === 'following' ? 'text-twitter-blue font-extrabold' : 'text-zinc-400'}>
              Following
            </span>
            {activeTab === 'following' && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-twitter-blue rounded-full" />
            )}
          </button>
          
          <button
            onClick={() => handleTabChange('explore')}
            className="flex-1 py-3 text-center text-sm font-bold transition-colors hover:bg-zinc-900/40 relative cursor-pointer"
          >
            <span className={activeTab === 'explore' ? 'text-twitter-blue font-extrabold' : 'text-zinc-400'}>
              For You
            </span>
            {activeTab === 'explore' && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 bg-twitter-blue rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* Tweet Composer */}
      <TweetComposer placeholder="What's happening?!" onFinish={() => refetch()} />

      {/* Feed List */}
      <div className="flex flex-col">
        {isLoading ? (
          <div>
            {[...Array(5)].map((_, i) => (
              <TweetSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-zinc-500 font-semibold text-sm">
            Failed to load posts. Check your connection.
          </div>
        ) : tweetsList.length > 0 ? (
          <>
            {tweetsList.map((tweet) => (
              <TweetCard key={tweet.id} tweet={tweet} />
            ))}
            
            {/* Simple Pagination control button */}
            {data?.next && (
              <button
                onClick={() => setPage(prev => prev + 1)}
                className="py-4 text-sm text-twitter-blue font-bold hover:bg-zinc-900/30 border-t border-zinc-800 transition-colors w-full cursor-pointer text-center"
              >
                Show more posts
              </button>
            )}
          </>
        ) : (
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center gap-2">
            <span className="font-bold text-lg text-zinc-400">Welcome to Antigravity!</span>
            <span className="text-xs max-w-xs leading-relaxed">
              When users you follow post updates, they'll show up here. Check the 'For You' tab to discover trending conversations.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
