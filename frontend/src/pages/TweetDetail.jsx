import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api from '../services/api';
import TweetCard from '../components/tweets/TweetCard';
import TweetComposer from '../components/tweets/TweetComposer';
import { TweetSkeleton } from '../components/common/LoadingSkeleton';

const TweetDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Fetch thread details
  const { data: threadData, isLoading, isError, refetch } = useQuery({
    queryKey: ['tweet-detail', id],
    queryFn: async () => {
      const response = await api.get(`/tweets/${id}/thread/`);
      return response.data;
    },
  });

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left">
      {/* Header bar */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800 p-3 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-zinc-900 rounded-full text-zinc-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-extrabold text-lg text-zinc-100">Thread</h1>
      </header>

      {isLoading ? (
        <div>
          {[...Array(3)].map((_, i) => (
            <TweetSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="p-12 text-center text-zinc-500 font-semibold text-sm">
          Failed to load conversation thread.
        </div>
      ) : (
        <div className="flex flex-col">
          {/* Render Parent Tweets */}
          {threadData.parents && threadData.parents.map((parent) => (
            <TweetCard key={parent.id} tweet={parent} />
          ))}

          {/* Render Main Tweet Card */}
          <div className="bg-zinc-900/10 border-y border-zinc-800/40">
            <TweetCard tweet={threadData.tweet} isDetail={true} />
          </div>

          {/* Reply composer box */}
          <div className="border-b border-zinc-800">
            <TweetComposer 
              placeholder="Tweet your reply!" 
              parentId={threadData.tweet.id} 
              onFinish={() => refetch()} 
            />
          </div>

          {/* Render Replies list */}
          <div className="flex flex-col">
            {threadData.replies && threadData.replies.length > 0 ? (
              threadData.replies.map((reply) => (
                <TweetCard key={reply.id} tweet={reply} />
              ))
            ) : (
              <div className="p-8 text-center text-zinc-500 text-xs">No replies yet. Be the first to comment!</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TweetDetail;
