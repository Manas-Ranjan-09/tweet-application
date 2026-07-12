import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, Hash, Bell, Mail, Bookmark, User, Shield, LogOut, Feather
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';

const Sidebar = ({ onOpenCompose }) => {
  const { user, logout } = useContext(AuthContext);
  const { newNotificationCount, setNewNotificationCount } = useContext(SocketContext);
  const navigate = useNavigate();

  const handleNotificationsClick = () => {
    setNewNotificationCount(0);
  };

  const navItems = [
    { name: 'Home', path: '/home', icon: Home },
    { name: 'Explore', path: '/explore', icon: Hash },
    {
      name: 'Notifications',
      path: '/notifications',
      icon: Bell,
      badge: newNotificationCount > 0 ? newNotificationCount : null,
      onClick: handleNotificationsClick
    },
    { name: 'Messages', path: '/messages', icon: Mail },
    { name: 'Bookmarks', path: '/bookmarks', icon: Bookmark },
    { name: 'Profile', path: `/profile/${user?.username}`, icon: User },
  ];

  // If user is admin/staff, append Admin Dashboard path
  if (user?.is_staff) {
    navItems.push({ name: 'Admin Panel', path: '/admin', icon: Shield });
  }

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="w-16 md:w-64 h-screen sticky top-0 flex flex-col justify-between p-3 border-r border-zinc-800 bg-zinc-950/80 backdrop-blur-md z-30 select-none">
      <div className="flex flex-col items-center md:items-stretch gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3 p-3 text-twitter-blue hover:bg-zinc-900 rounded-full cursor-pointer w-fit" onClick={() => navigate('/home')}>
          <Feather className="w-8 h-8 fill-twitter-blue stroke-twitter-blue" />
          <span className="hidden md:inline font-bold text-2xl tracking-wide bg-gradient-to-r from-twitter-blue to-cyan-400 bg-clip-text text-transparent">NexTweet</span>
        </div>

        {/* Navigation links */}
        <nav className="flex flex-col gap-1 w-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={item.onClick}
                className={({ isActive }) => `
                  flex items-center gap-4 p-3 rounded-full transition-all duration-200 w-full md:w-fit lg:w-full
                  ${isActive
                    ? 'font-bold text-twitter-blue bg-zinc-900'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'}
                `}
              >
                <div className="relative">
                  <Icon className="w-6 h-6" />
                  {item.badge && (
                    <span className="absolute -top-1 -right-1 bg-twitter-blue text-white text-[10px] font-bold rounded-full px-1.5 min-w-4 h-4 flex items-center justify-center animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="hidden md:inline text-lg">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Composer Post button */}
        <button
          onClick={onOpenCompose}
          className="flex items-center justify-center gap-2 p-3 md:py-3 md:px-6 bg-gradient-to-r from-twitter-blue to-cyan-500 hover:from-twitter-blue-hover hover:to-cyan-600 text-white font-bold rounded-full transition-all duration-300 w-fit md:w-full mt-2 shadow-lg shadow-twitter-blue/20 hover:shadow-cyan-500/25"
        >
          <Feather className="w-5 h-5" />
          <span className="hidden md:inline text-base">Post</span>
        </button>
      </div>

      {/* User profile actions */}
      <div className="flex flex-col items-center md:items-stretch gap-2">
        {user && (
          <div className="flex items-center justify-between p-2 rounded-full hover:bg-zinc-900/60 transition-colors w-full border border-zinc-900">
            <div className="flex items-center gap-3 overflow-hidden">
              <img
                src={user.profile?.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'}
                alt={user.username}
                className="w-10 h-10 rounded-full object-cover border border-zinc-800"
              />
              <div className="hidden md:flex flex-col text-left text-sm overflow-hidden">
                <span className="font-semibold text-zinc-100 truncate">{user.username}</span>
                <span className="text-zinc-500 text-xs truncate">@{user.username}</span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="hidden md:block text-zinc-500 hover:text-red-400 p-1.5 rounded-full hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
