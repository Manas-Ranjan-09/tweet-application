import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Feather, ArrowRight, Lock, User, Mail } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Register = () => {
  const { register: authRegister } = useContext(AuthContext);
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const { 
    register, 
    handleSubmit, 
    watch,
    formState: { errors } 
  } = useForm();

  const passwordVal = watch('password');

  const onSubmit = async (data) => {
    setSubmitting(true);
    const result = await authRegister(data.username, data.email, data.password, data.password_confirm);
    setSubmitting(false);

    if (result.success) {
      toast.success('Registered successfully! Welcome to Antigravity.');
      navigate('/home');
    } else {
      // Handle custom nested backend errors
      const errs = result.error;
      if (typeof errs === 'object') {
        Object.entries(errs).forEach(([field, msg]) => {
          toast.error(`${field}: ${msg}`);
        });
      } else {
        toast.error(result.error?.detail || "Registration failed. Try again.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 relative select-none">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-twitter-blue/10 rounded-full blur-3xl" />

      <div className="max-w-md w-full p-8 bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl glass-card z-10 text-left flex flex-col gap-5">
        
        {/* Header */}
        <div className="flex flex-col gap-1 items-center md:items-start text-center md:text-left">
          <Feather className="w-10 h-10 text-twitter-blue" />
          <h2 className="font-bold text-2xl text-zinc-100 mt-1">Create your account</h2>
          <p className="text-zinc-500 text-xs font-semibold">Join Antigravity to post updates and follow friends</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          
          {/* Username */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Username</label>
            <div className="relative">
              <input
                type="text"
                {...register('username', { 
                  required: 'Username is required',
                  pattern: { value: /^[a-zA-Z0-9_]+$/, message: 'Alphanumeric and underscores only' }
                })}
                placeholder="Choose handle"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <User className="absolute left-3.5 top-2.5 w-4 h-4 text-zinc-500" />
            </div>
            {errors.username && (
              <span className="text-red-400 text-[10px] font-bold">{errors.username.message}</span>
            )}
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Email Address</label>
            <div className="relative">
              <input
                type="email"
                {...register('email', { required: 'Email is required' })}
                placeholder="name@example.com"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <Mail className="absolute left-3.5 top-2.5 w-4 h-4 text-zinc-500" />
            </div>
            {errors.email && (
              <span className="text-red-400 text-[10px] font-bold">{errors.email.message}</span>
            )}
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Password</label>
            <div className="relative">
              <input
                type="password"
                {...register('password', { 
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' }
                })}
                placeholder="••••••••"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <Lock className="absolute left-3.5 top-2.5 w-4 h-4 text-zinc-500" />
            </div>
            {errors.password && (
              <span className="text-red-400 text-[10px] font-bold">{errors.password.message}</span>
            )}
          </div>

          {/* Confirm Password */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Confirm Password</label>
            <div className="relative">
              <input
                type="password"
                {...register('password_confirm', { 
                  required: 'Please confirm your password',
                  validate: val => val === passwordVal || 'Passwords do not match'
                })}
                placeholder="••••••••"
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-sm text-zinc-200 outline-none focus:border-twitter-blue transition-colors"
              />
              <Lock className="absolute left-3.5 top-2.5 w-4 h-4 text-zinc-500" />
            </div>
            {errors.password_confirm && (
              <span className="text-red-400 text-[10px] font-bold">{errors.password_confirm.message}</span>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 mt-3 bg-gradient-to-r from-twitter-blue to-cyan-500 hover:from-twitter-blue-hover hover:to-cyan-600 text-white font-bold rounded-xl transition-all duration-300 shadow-md shadow-twitter-blue/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>{submitting ? 'Registering...' : 'Sign Up'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center text-xs text-zinc-500">
          Already have an account?{' '}
          <Link to="/login" className="text-twitter-blue font-bold hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
