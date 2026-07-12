import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Feather, Sparkles } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const Landing = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/home');
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="min-h-screen bg-radial from-zinc-900 via-zinc-950 to-black flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background neon glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-twitter-blue/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

      <div className="max-w-6xl w-full grid md:grid-cols-2 gap-12 items-center z-10 p-6 md:p-12 glass border border-zinc-800 rounded-3xl shadow-2xl relative">
        
        {/* Left Side: Brand presentation */}
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col gap-6 text-left"
        >
          <div className="flex items-center gap-3 text-twitter-blue">
            <Feather className="w-12 h-12 fill-twitter-blue" />
            <h1 className="font-extrabold text-3xl md:text-4xl tracking-tight">Antigravity</h1>
          </div>
          <h2 className="font-extrabold text-4xl md:text-6xl tracking-tight leading-none bg-gradient-to-r from-zinc-100 via-zinc-300 to-twitter-blue bg-clip-text text-transparent">
            Happening now. Join today.
          </h2>
          <p className="text-zinc-400 text-base md:text-lg leading-relaxed max-w-md">
            Express yourself, connect with peers, and see what the world is talking about. Secure, real-time, and beautifully light-years ahead.
          </p>
          <div className="flex items-center gap-2 text-zinc-500 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Powered by Django Channels & React 19</span>
          </div>
        </motion.div>

        {/* Right Side: Quick navigation Actions */}
        <motion.div 
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-col gap-5 p-6 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl shadow-xl w-full max-w-sm justify-self-center md:justify-self-end"
        >
          <span className="font-bold text-xl text-zinc-200 text-left">Get Started</span>
          
          <button 
            onClick={() => navigate('/register')}
            className="w-full py-3 bg-gradient-to-r from-twitter-blue to-cyan-500 hover:from-twitter-blue-hover hover:to-cyan-600 text-white font-bold rounded-full transition-all duration-300 shadow-md shadow-twitter-blue/15 hover:shadow-cyan-500/20 hover:scale-[1.01] cursor-pointer"
          >
            Create Account
          </button>
          
          <div className="flex items-center gap-3 my-1">
            <div className="h-[1px] bg-zinc-800 flex-1" />
            <span className="text-zinc-500 text-xs font-bold uppercase">Or</span>
            <div className="h-[1px] bg-zinc-800 flex-1" />
          </div>

          <button 
            onClick={() => navigate('/login')}
            className="w-full py-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 font-bold rounded-full transition-colors cursor-pointer"
          >
            Sign In
          </button>

          <span className="text-zinc-600 text-[10px] text-center mt-2 leading-relaxed">
            By signing up, you agree to our Terms of Service and Privacy Policy, including Cookie Use.
          </span>
        </motion.div>
      </div>
    </div>
  );
};

export default Landing;
