import React from 'react';

export const TweetSkeleton = () => {
  return (
    <div className="border-b border-zinc-800 p-4 flex gap-3 animate-pulse">
      <div className="w-10 h-10 bg-zinc-800 rounded-full flex-shrink-0" />
      <div className="flex-1 flex flex-col gap-2">
        <div className="flex gap-2 items-center">
          <div className="h-4 w-24 bg-zinc-800 rounded" />
          <div className="h-3 w-16 bg-zinc-850 rounded" />
        </div>
        <div className="h-4 w-full bg-zinc-800 rounded" />
        <div className="h-4 w-3/4 bg-zinc-800 rounded" />
        <div className="flex justify-between items-center mt-3 max-w-sm">
          <div className="h-3 w-8 bg-zinc-850 rounded" />
          <div className="h-3 w-8 bg-zinc-850 rounded" />
          <div className="h-3 w-8 bg-zinc-850 rounded" />
          <div className="h-3 w-8 bg-zinc-850 rounded" />
        </div>
      </div>
    </div>
  );
};

export const ProfileSkeleton = () => {
  return (
    <div className="animate-pulse">
      {/* Cover placeholder */}
      <div className="h-48 w-full bg-zinc-850" />
      {/* Avatar placeholder */}
      <div className="px-4 relative -top-16 flex justify-between items-end">
        <div className="w-32 h-32 bg-zinc-800 rounded-full border-4 border-zinc-950" />
        <div className="h-9 w-28 bg-zinc-800 rounded-full mb-2" />
      </div>
      {/* Text placeholders */}
      <div className="px-4 -mt-10 flex flex-col gap-3">
        <div className="h-6 w-40 bg-zinc-800 rounded" />
        <div className="h-4 w-24 bg-zinc-850 rounded" />
        <div className="h-4 w-full bg-zinc-800 rounded" />
        <div className="flex gap-4 mt-2">
          <div className="h-4 w-20 bg-zinc-850 rounded" />
          <div className="h-4 w-20 bg-zinc-850 rounded" />
        </div>
      </div>
    </div>
  );
};
