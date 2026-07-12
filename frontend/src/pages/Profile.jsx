import React, { useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, Link as LinkIcon, MapPin, Edit3, ArrowLeft, ShieldCheck, 
  Settings, Lock, EyeOff, UserMinus, UserPlus, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { ProfileSkeleton, TweetSkeleton } from '../components/common/LoadingSkeleton';
import TweetCard from '../components/tweets/TweetCard';
import Modal from '../components/common/Modal';

const Profile = () => {
  const { username } = useParams();
  const { user: currentUser, updateProfileState } = useContext(AuthContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showEditModal, setShowEditModal] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  // Fetch profile details
  const { data: profile, isLoading: isProfileLoading, isError: isProfileError } = useQuery({
    queryKey: ['profile', username],
    queryFn: async () => {
      const response = await api.get(`/users/${username}/`);
      return response.data;
    },
    onSuccess: (data) => {
      // Prefill edit forms
      setEditBio(data.bio || '');
      setEditLocation(data.location || '');
      setEditWebsite(data.website || '');
    }
  });

  // Fetch profile tweets
  const { data: tweetsData, isLoading: isTweetsLoading } = useQuery({
    queryKey: ['profile-tweets', username],
    queryFn: async () => {
      const response = await api.get('/tweets/', {
        params: { author_username: username }
      });
      return response.data.results || response.data;
    },
    enabled: !!profile,
  });

  // Follow/Unfollow Mutation
  const followMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/users/${username}/follow/`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      queryClient.invalidateQueries({ queryKey: ['suggested-users'] });
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
    }
  });

  // Block Mutation
  const blockMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/users/${username}/block/`);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.is_blocked ? "User Blocked!" : "User Unblocked");
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      if (data.is_blocked) navigate('/home');
    }
  });

  // Mute Mutation
  const muteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/users/${username}/mute/`);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.is_muted ? "User Muted!" : "User Unmuted");
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
    }
  });

  // Edit Profile Mutation
  const editProfileMutation = useMutation({
    mutationFn: async (formData) => {
      const response = await api.patch(`/users/${username}/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Profile updated successfully!");
      setShowEditModal(false);
      
      // Update global context profile state
      updateProfileState(data);
      
      // Refresh queries
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
    },
    onError: () => {
      toast.error("Failed to update profile.");
    }
  });

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('bio', editBio);
    formData.append('location', editLocation);
    formData.append('website', editWebsite);
    
    if (avatarFile) {
      formData.append('avatar', avatarFile);
    }
    if (coverFile) {
      formData.append('cover', coverFile);
    }

    editProfileMutation.mutate(formData);
  };

  const isMe = currentUser?.username === username;
  const tweetsList = tweetsData || [];

  if (isProfileError) {
    return (
      <div className="flex-1 p-12 text-center text-zinc-500 font-semibold border-r border-zinc-800">
        Profile not found, or access denied.
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 text-left relative">
      {/* Header bar */}
      <header className="sticky top-0 glass z-20 border-b border-zinc-800 p-3 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-zinc-900 rounded-full text-zinc-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="font-extrabold text-lg text-zinc-100 flex items-center gap-1.5">
            @{username}
            {profile?.is_verified && <ShieldCheck className="w-4 h-4 text-twitter-blue fill-twitter-blue/10" />}
          </h1>
          <span className="text-zinc-500 text-xs font-semibold">{tweetsList.length} posts</span>
        </div>
      </header>

      {isProfileLoading ? (
        <ProfileSkeleton />
      ) : (
        <div>
          {/* Cover photo banner */}
          <div className="h-44 md:h-52 w-full bg-zinc-850 relative overflow-hidden">
            {profile.cover ? (
              <img src={profile.cover} alt="cover" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-zinc-800 to-zinc-900" />
            )}
          </div>

          {/* Profile metadata wrapper */}
          <div className="px-4 pb-4 border-b border-zinc-800 relative select-none">
            {/* Avatar and Buttons */}
            <div className="flex justify-between items-end -mt-16 mb-4">
              <img 
                src={profile.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                alt="avatar" 
                className="w-28 h-28 md:w-32 md:h-32 rounded-full object-cover border-4 border-zinc-950 flex-shrink-0 bg-zinc-900"
              />
              
              <div className="flex gap-2">
                {isMe ? (
                  <button
                    onClick={() => {
                      setEditBio(profile.bio || '');
                      setEditLocation(profile.location || '');
                      setEditWebsite(profile.website || '');
                      setShowEditModal(true);
                    }}
                    className="flex items-center gap-1.5 py-1.5 px-4 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-200 hover:text-zinc-100 font-bold rounded-full text-sm transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Profile</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => muteMutation.mutate()}
                      className="p-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                      title={profile.is_muted ? "Unmute User" : "Mute User"}
                    >
                      {profile.is_muted ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => blockMutation.mutate()}
                      className="p-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-full text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      title={profile.is_blocked ? "Unblock User" : "Block User"}
                    >
                      <Lock className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => followMutation.mutate()}
                      disabled={followMutation.isPending}
                      className={`
                        flex items-center gap-1.5 py-1.5 px-5 font-bold rounded-full text-sm transition-all cursor-pointer
                        ${profile.is_following 
                          ? 'bg-zinc-800 border border-zinc-700 text-twitter-blue' 
                          : 'bg-zinc-100 hover:bg-zinc-200 border-transparent text-zinc-950'}
                      `}
                    >
                      {profile.is_following ? <UserMinus className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                      <span>{profile.is_following ? 'Unfollow' : 'Follow'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Profile detail text descriptions */}
            <div className="flex flex-col gap-2 mt-2">
              <div>
                <h2 className="font-extrabold text-xl text-zinc-100 flex items-center gap-1">
                  @{profile.username}
                  {profile.is_verified && <ShieldCheck className="w-4.5 h-4.5 text-twitter-blue fill-twitter-blue/10" />}
                </h2>
                <span className="text-zinc-500 text-xs">@{profile.username}</span>
              </div>

              {profile.bio && (
                <p className="text-zinc-300 text-sm leading-relaxed mt-1">{profile.bio}</p>
              )}

              {/* Badges details (Location, Website, Joined) */}
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-zinc-500 text-xs mt-1.5">
                {profile.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{profile.location}</span>
                  </div>
                )}
                {profile.website && (
                  <div className="flex items-center gap-1">
                    <LinkIcon className="w-3.5 h-3.5" />
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-twitter-blue hover:underline truncate max-w-[150px]">
                      {profile.website}
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Joined Antigravity</span>
                </div>
              </div>

              {/* Follow counters */}
              <div className="flex gap-4 text-xs mt-3 select-none">
                <div className="cursor-pointer hover:underline text-zinc-400">
                  <span className="font-bold text-zinc-100">{profile.following_count}</span> Following
                </div>
                <div className="cursor-pointer hover:underline text-zinc-400">
                  <span className="font-bold text-zinc-100">{profile.followers_count}</span> Followers
                </div>
              </div>
            </div>
          </div>

          {/* User's tweets Feed */}
          <div className="flex flex-col">
            <div className="border-b border-zinc-800 p-3 font-bold text-sm text-zinc-400 text-left bg-zinc-950/30">
              Posts
            </div>
            {isTweetsLoading ? (
              <div>
                {[...Array(3)].map((_, i) => (
                  <TweetSkeleton key={i} />
                ))}
              </div>
            ) : tweetsList.length > 0 ? (
              tweetsList.map((tweet) => (
                <TweetCard key={tweet.id} tweet={tweet} />
              ))
            ) : (
              <div className="p-12 text-center text-zinc-500 text-sm">@{username} hasn't posted anything yet.</div>
            )}
          </div>
        </div>
      )}

      {/* Edit Profile Modal Dialog */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Profile Details">
        <form onSubmit={handleEditSubmit} className="flex flex-col gap-4 text-sm text-left">
          
          {/* Avatar Upload */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Avatar Image</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files[0])}
              className="bg-zinc-950 p-2 rounded-xl border border-zinc-850 text-zinc-300"
            />
          </div>

          {/* Cover Upload */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Cover Banner</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files[0])}
              className="bg-zinc-950 p-2 rounded-xl border border-zinc-850 text-zinc-300"
            />
          </div>

          {/* Bio input */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Biography</label>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Tell us about yourself..."
              rows={3}
              maxLength={160}
              className="w-full bg-zinc-950 border border-zinc-850 p-2.5 rounded-xl text-zinc-200 outline-none focus:border-twitter-blue"
            />
          </div>

          {/* Location input */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Location</label>
            <input
              type="text"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              placeholder="E.g., San Francisco, CA"
              className="w-full bg-zinc-950 border border-zinc-850 p-2.5 rounded-xl text-zinc-200 outline-none focus:border-twitter-blue"
            />
          </div>

          {/* Website input */}
          <div className="flex flex-col gap-1">
            <label className="text-zinc-400 text-xs font-semibold">Website</label>
            <input
              type="url"
              value={editWebsite}
              onChange={(e) => setEditWebsite(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-zinc-950 border border-zinc-850 p-2.5 rounded-xl text-zinc-200 outline-none focus:border-twitter-blue"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={editProfileMutation.isPending}
            className="self-end py-2 px-5 bg-twitter-blue hover:bg-twitter-blue-hover text-white font-bold rounded-full transition-all duration-200 cursor-pointer shadow-md"
          >
            {editProfileMutation.isPending ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default Profile;
