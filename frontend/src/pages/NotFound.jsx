import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Feather, Compass } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 text-center select-none relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-twitter-blue/5 rounded-full blur-3xl" />
      
      <div className="flex flex-col items-center gap-4 z-10">
        <Feather className="w-14 h-14 text-twitter-blue fill-twitter-blue/10" />
        <h1 className="text-4xl md:text-5xl font-black text-zinc-100 tracking-tight mt-2">404 - Lost Orbit</h1>
        <p className="text-zinc-500 text-sm md:text-base max-w-sm leading-relaxed">
          The page you are looking for doesn't exist, has been suspended, or was pulled away by strong gravitational forces.
        </p>
        
        <button
          onClick={() => navigate('/')}
          className="mt-4 flex items-center gap-2 py-2.5 px-6 bg-gradient-to-r from-twitter-blue to-cyan-500 hover:from-twitter-blue-hover hover:to-cyan-600 text-white font-bold rounded-full transition-all duration-300 shadow-md shadow-twitter-blue/10 cursor-pointer"
        >
          <Compass className="w-4.5 h-4.5" />
          <span>Return Home</span>
        </button>
      </div>
    </div>
  );
};

export default NotFound;
