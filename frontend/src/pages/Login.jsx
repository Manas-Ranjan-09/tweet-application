import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Feather, ArrowRight, Lock, User } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const { 
    register, 
    handleSubmit, 
    formState: { errors } 
  } = useForm();

  const onSubmit = async (data) => {
    setSubmitting(true);
    const result = await login(data.username, data.password);
    setSubmitting(false);

    if (result.success) {
      toast.success('Logged in successfully!');
      navigate('/home');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 relative select-none">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-twitter-blue/10 rounded-full blur-3xl" />

      <div className="max-w-md w-full p-8 bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl glass-card z-10 text-left flex flex-col gap-6">
        
        {/* Header */}
        <div className="flex flex-col gap-1 items-center md:items-start text-center md:text-left">
          <Feather className="w-10 h-10 text-twitter-blue" />
          <h2 className="font-bold text-2xl text-zinc-100 mt-2">Sign in to Antigravity</h2>
          <p className="text-zinc-500 text-xs font-semibold">Enter your credentials below to access your feed</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          
          {/* Username Field */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Username</label>
            <div className="relative">
              <input
                type="text"
                {...register('username', { required: 'Username is required' })}
                placeholder="Enter username"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <User className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
            </div>
            {errors.username && (
              <span className="text-red-400 text-[10px] font-bold mt-0.5">{errors.username.message}</span>
            )}
          </div>

          {/* Password Field */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label className="text-zinc-400 text-xs font-semibold">Password</label>
              <Link to="/forgot-password" className="text-twitter-blue text-[10px] font-semibold hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type="password"
                {...register('password', { required: 'Password is required' })}
                placeholder="••••••••"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
            </div>
            {errors.password && (
              <span className="text-red-400 text-[10px] font-bold mt-0.5">{errors.password.message}</span>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 mt-2 bg-gradient-to-r from-twitter-blue to-cyan-500 hover:from-twitter-blue-hover hover:to-cyan-600 text-white font-bold rounded-xl transition-all duration-300 shadow-md shadow-twitter-blue/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Footer link */}
        <div className="text-center text-xs text-zinc-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-twitter-blue font-bold hover:underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
