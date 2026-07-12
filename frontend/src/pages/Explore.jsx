import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Compass, Sliders, Users, FileText } from 'lucide-react';
import api from '../services/api';
import TweetCard from '../components/tweets/TweetCard';
import { TweetSkeleton } from '../components/common/LoadingSkeleton';

const Explore = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryParam = searchParams.get('q') || '';
  
  const [searchInput, setSearchInput] = useState(queryParam);
  const [activeFilter, setActiveFilter] = useState('top'); // top, latest, media, people

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() });
    } else {
      setSearchParams({});
    }
  };

  // Perform search query
  const { data, isLoading, isError } = useQuery({
    queryKey: ['search', queryParam, activeFilter],
    queryFn: async () => {
      if (!queryParam.trim()) return null;
      const response = await api.get('/tweets/search/', {
        params: {
          q: queryParam.trim(),
          filter: activeFilter
        }
      });
      return response.data;
    },
    enabled: !!queryParam.trim()
  });

  const tweetsList = data?.tweets || [];
  const peopleList = data?.people || [];

  const filters = [
    { id: 'top', name: 'Top' },
    { id: 'latest', name: 'Latest' },
    { id: 'media', name: 'Media' },
    { id: 'people', name: 'People' },
  ];

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left">
      {/* Header Search Box */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800 p-3 flex flex-col gap-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search queries, tags, or @users..."
            className="w-full bg-zinc-900 text-zinc-100 placeholder-zinc-500 pl-11 pr-4 py-2 rounded-full border border-zinc-850 focus:border-twitter-blue focus:ring-1 focus:ring-twitter-blue outline-none text-sm transition-all"
          />
          <Search className="absolute left-4 top-2.5 w-4.5 h-4.5 text-zinc-500" />
        </form>

        {/* Tab Filters */}
        {queryParam && (
          <div className="flex justify-around border-t border-zinc-800/80 pt-2">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id)}
                className={`py-1.5 px-3 text-xs font-bold rounded-full transition-all cursor-pointer ${activeFilter === f.id ? 'bg-twitter-blue text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Container */}
      <div className="flex flex-col">
        {!queryParam ? (
          /* Empty/Explore Intro State */
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center gap-4">
            <Compass className="w-12 h-12 text-zinc-700 animate-spin-slow" />
            <div className="flex flex-col gap-1">
              <span className="font-bold text-lg text-zinc-300">Explore Antigravity</span>
              <span className="text-xs max-w-sm leading-relaxed">
                Type search queries above to lookup hashtags, verify users, or retrieve popular media uploads.
              </span>
            </div>
            {/* Quick-links hashtags shortcuts */}
            <div className="flex gap-2 flex-wrap justify-center mt-2 max-w-xs">
              {['#django', '#react', '#websockets', '#celery'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchParams({ q: tag })}
                  className="py-1 px-3 bg-zinc-900 border border-zinc-850 hover:border-zinc-700 rounded-full text-xs text-zinc-400 font-semibold cursor-pointer transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        ) : isLoading ? (
          <div>
            {[...Array(4)].map((_, i) => (
              <TweetSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-zinc-500 text-sm font-semibold">
            Search error. Please try again.
          </div>
        ) : activeFilter === 'people' ? (
          /* People profiles results list */
          peopleList.length > 0 ? (
            <div className="flex flex-col p-2 gap-2">
              {peopleList.map((profile) => (
                <div 
                  key={profile.id}
                  onClick={() => navigate(`/profile/${profile.username}`)}
                  className="flex items-center gap-3 p-3 bg-zinc-900/20 border border-zinc-850 hover:border-zinc-800 rounded-xl cursor-pointer transition-colors"
                >
                  <img src={profile.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} className="w-11 h-11 rounded-full object-cover border border-zinc-800" />
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-zinc-200">@{profile.username}</span>
                    <p className="text-zinc-500 text-xs mt-0.5 truncate max-w-sm">{profile.bio || 'Antigravity user'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-zinc-500 text-sm">No profiles found matching: "{queryParam}"</div>
          )
        ) : (
          /* Tweets results list */
          tweetsList.length > 0 ? (
            tweetsList.map((tweet) => (
              <TweetCard key={tweet.id} tweet={tweet} />
            ))
          ) : (
            <div className="p-12 text-center text-zinc-500 text-sm">No tweets found matching: "{queryParam}"</div>
          )
        )}
      </div>
    </div>
  );
};

export default Explore;
