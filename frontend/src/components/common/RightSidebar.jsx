import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Flame, UserCheck, Plus, Check } from 'lucide-react';
import api from '../../services/api';

const RightSidebar = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Fetch trending hashtags
  const { data: trendingData, isLoading: isTrendingLoading } = useQuery({
    queryKey: ['trending'],
    queryFn: async () => {
      const response = await api.get('/tweets/trending/');
      return response.data;
    },
    refetchInterval: 60000, // every 1 min
  });

  // Fetch suggested users
  const { data: suggestionsData, isLoading: isSuggestionsLoading } = useQuery({
    queryKey: ['suggested-users'],
    queryFn: async () => {
      const response = await api.get('/users/suggested/');
      return response.data;
    },
  });

  // Follow/Unfollow mutation
  const followMutation = useMutation({
    mutationFn: async (username) => {
      const response = await api.post(`/users/${username}/follow/`);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate queries to refresh lists
      queryClient.invalidateQueries({ queryKey: ['suggested-users'] });
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  return (
    <aside className="hidden lg:flex flex-col gap-4 w-80 h-screen sticky top-0 p-4 border-l border-zinc-800 bg-zinc-950/40 backdrop-blur-md select-none overflow-y-auto">
      {/* Search Input */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Twitter/X..."
          className="w-full bg-zinc-900 text-zinc-100 placeholder-zinc-500 pl-11 pr-4 py-2.5 rounded-full border border-zinc-800 focus:border-twitter-blue focus:ring-1 focus:ring-twitter-blue outline-none transition-all duration-200 text-sm"
        />
        <Search className="absolute left-4 top-3 w-4 h-4 text-zinc-500" />
      </form>

      {/* Trending Box */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2 text-zinc-100">
          <Flame className="w-5 h-5 text-orange-500" /> What's happening
        </h2>
        {isTrendingLoading ? (
          <div className="flex flex-col gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-10 bg-zinc-800/50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : trendingData && trendingData.length > 0 ? (
          <div className="flex flex-col gap-3">
            {trendingData.map((tag) => (
              <div 
                key={tag.id} 
                onClick={() => navigate(`/explore?q=%23${tag.name}`)}
                className="group flex flex-col cursor-pointer hover:bg-zinc-800/30 p-1.5 rounded-lg transition-colors"
              >
                <span className="text-zinc-500 text-xs">Trending Topics</span>
                <span className="text-zinc-200 font-bold group-hover:text-twitter-blue transition-colors text-sm">#{tag.name}</span>
                <span className="text-zinc-500 text-xs mt-0.5">{tag.tweet_count} posts</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 text-xs">No topics trending today.</p>
        )}
      </div>

      {/* Suggestions Box */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2 text-zinc-100">
          <UserCheck className="w-5 h-5 text-twitter-blue" /> Who to follow
        </h2>
        {isSuggestionsLoading ? (
          <div className="flex flex-col gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-zinc-800/50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : suggestionsData && suggestionsData.length > 0 ? (
          <div className="flex flex-col gap-3">
            {suggestionsData.map((profile) => (
              <div key={profile.id} className="flex items-center justify-between gap-2 hover:bg-zinc-800/20 p-1.5 rounded-lg transition-colors">
                <div 
                  onClick={() => navigate(`/profile/${profile.username}`)}
                  className="flex items-center gap-2 cursor-pointer overflow-hidden"
                >
                  <img 
                    src={profile.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                    alt={profile.username}
                    className="w-10 h-10 rounded-full object-cover border border-zinc-800"
                  />
                  <div className="flex flex-col text-left overflow-hidden text-sm">
                    <span className="font-bold text-zinc-200 hover:underline truncate">@{profile.username}</span>
                    <span className="text-zinc-500 text-xs truncate">{profile.bio || 'Twitter Clone user'}</span>
                  </div>
                </div>

                <button
                  onClick={() => followMutation.mutate(profile.username)}
                  disabled={followMutation.isPending}
                  className={`
                    p-1.5 rounded-full border transition-all cursor-pointer
                    ${profile.is_following 
                      ? 'bg-zinc-800 border-zinc-700 text-twitter-blue' 
                      : 'bg-zinc-100 hover:bg-zinc-200 border-transparent text-zinc-950'}
                  `}
                >
                  {profile.is_following ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 text-xs">No suggested profiles found.</p>
        )}
      </div>
    </aside>
  );
};

export default RightSidebar;
