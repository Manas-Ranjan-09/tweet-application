import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, FileText, Heart, ShieldAlert, BadgeCheck, UserX, Check, XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Redirect if not staff/admin
  useEffect(() => {
    if (user && !user.is_staff) {
      toast.error("Access denied. Admin privileges required.");
      navigate('/home');
    }
  }, [user, navigate]);

  // Fetch admin metrics
  const { data: metricsData, isLoading: isMetricsLoading } = useQuery({
    queryKey: ['admin-metrics'],
    queryFn: async () => {
      const response = await api.get('/reports/analytics/');
      return response.data.metrics;
    },
    refetchInterval: 30000, // refresh every 30s
  });

  // Fetch reports list
  const { data: reportsList, isLoading: isReportsLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: async () => {
      const response = await api.get('/reports/');
      return response.data.results || response.data;
    },
  });

  // Moderation Mutations
  const resolveMutation = useMutation({
    mutationFn: async (reportId) => {
      await api.post(`/reports/${reportId}/resolve/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-metrics'] });
      toast.success("Report marked resolved");
    }
  });

  const ignoreMutation = useMutation({
    mutationFn: async (reportId) => {
      await api.post(`/reports/${reportId}/ignore/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-metrics'] });
      toast.success("Report ignored");
    }
  });

  const suspendMutation = useMutation({
    mutationFn: async (reportId) => {
      await api.post(`/reports/${reportId}/suspend-user/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-metrics'] });
      toast.success("User suspended successfully");
    }
  });

  const unsuspendMutation = useMutation({
    mutationFn: async (reportId) => {
      await api.post(`/reports/${reportId}/unsuspend-user/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-metrics'] });
      toast.success("User unsuspended");
    }
  });

  const stats = [
    { name: 'Total Users', value: metricsData?.users_count || 0, icon: Users, color: 'text-twitter-blue' },
    { name: 'Total Tweets', value: metricsData?.tweets_count || 0, icon: FileText, color: 'text-green-400' },
    { name: 'Total Likes', value: metricsData?.likes_count || 0, icon: Heart, color: 'text-red-400' },
    { name: 'Verified Profiles', value: metricsData?.verified_users_count || 0, icon: BadgeCheck, color: 'text-cyan-400' },
    { name: 'Suspended Accounts', value: metricsData?.suspended_users_count || 0, icon: UserX, color: 'text-purple-400' },
    { name: 'Pending Reports', value: metricsData?.pending_reports_count || 0, icon: ShieldAlert, color: 'text-amber-400' },
  ];

  return (
    <div className="flex-1 min-h-screen border-r border-zinc-800 p-4 text-left select-none">
      
      {/* Header */}
      <header className="mb-6 border-b border-zinc-800 pb-4">
        <h1 className="font-extrabold text-2xl text-zinc-100">Admin Control Panel</h1>
        <span className="text-zinc-500 text-xs font-semibold">System diagnostics and content moderation reports</span>
      </header>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {isMetricsLoading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="h-20 bg-zinc-900/60 rounded-xl animate-pulse border border-zinc-800" />
          ))
        ) : (
          stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.name} className="bg-zinc-900/50 border border-zinc-850 p-4 rounded-xl flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-zinc-500 text-xs font-semibold">{s.name}</span>
                  <span className="text-xl font-black text-zinc-100 mt-1">{s.value}</span>
                </div>
                <Icon className={`w-8 h-8 ${s.color} opacity-80`} />
              </div>
            );
          })
        )}
      </div>

      {/* Content Moderation Section */}
      <div className="flex flex-col gap-4">
        <h2 className="font-bold text-lg text-zinc-200 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-500" /> Content Moderation Reports
        </h2>

        <div className="flex flex-col gap-3.5">
          {isReportsLoading ? (
            <div className="h-20 text-center text-zinc-500 text-xs">Loading reports log...</div>
          ) : reportsList && reportsList.length > 0 ? (
            reportsList.map((report) => {
              const targetUser = report.tweet_detail?.author_profile?.username || report.profile_detail?.username || 'Unknown';
              return (
                <div 
                  key={report.id}
                  className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1 text-xs md:text-sm text-zinc-300">
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">
                        {report.status}
                      </span>
                      <span className="text-zinc-500">Report #{report.id} by @{report.reporter_detail?.username}</span>
                    </div>

                    <p className="mt-1.5 font-semibold text-zinc-200">
                      Reported user: <span className="text-twitter-blue">@{targetUser}</span>
                    </p>

                    <p className="text-zinc-400 mt-0.5">
                      Reason: "{report.reason}"
                    </p>

                    {report.tweet_detail && (
                      <p className="text-zinc-500 italic mt-1 bg-black/30 p-2 border border-zinc-850/50 rounded-lg text-[11px] max-w-xl">
                        Tweet content: "{report.tweet_detail.content}"
                      </p>
                    )}
                  </div>

                  {/* Moderation Actions button bar */}
                  {report.status === 'PENDING' && (
                    <div className="flex gap-2 self-end md:self-center">
                      <button
                        onClick={() => ignoreMutation.mutate(report.id)}
                        className="flex items-center gap-1 py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-full font-bold text-xs cursor-pointer transition-colors"
                        title="Ignore Report"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Ignore
                      </button>
                      <button
                        onClick={() => resolveMutation.mutate(report.id)}
                        className="flex items-center gap-1 py-1.5 px-3 bg-green-600/90 hover:bg-green-700 text-white rounded-full font-bold text-xs cursor-pointer transition-colors"
                        title="Resolve Report"
                      >
                        <Check className="w-3.5 h-3.5" /> Resolve
                      </button>
                      <button
                        onClick={() => suspendMutation.mutate(report.id)}
                        className="flex items-center gap-1 py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold text-xs cursor-pointer transition-colors"
                        title="Suspend Author Account"
                      >
                        <UserX className="w-3.5 h-3.5" /> Suspend
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-zinc-500 border border-zinc-850 border-dashed rounded-2xl text-xs">
              Excellent! No pending content reports in moderation queue.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
