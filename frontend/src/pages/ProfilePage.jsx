import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Award, Target, Activity, Clock, FileText, CheckCircle, ChevronRight, TrendingUp, BrainCircuit, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ProfileCard = ({ icon: Icon, title, value, subtitle, colorClass }) => (
    <motion.div 
        whileHover={{ y: -5 }}
        className="glass-dark p-6 rounded-[2rem] border border-white/5 relative overflow-hidden group"
    >
        <div className={`absolute top-0 right-0 w-24 h-24 blur-[40px] opacity-20 -z-10 ${colorClass}`} />
        <div className="flex items-center gap-4 mb-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${colorClass.replace('bg-', 'text-').replace('blur-', '')} bg-white/5`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{title}</p>
                <h3 className="text-3xl font-black text-white">{value}</h3>
            </div>
        </div>
        <p className="text-slate-400 text-xs font-medium">{subtitle}</p>
    </motion.div>
);

const ProfilePage = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/interview/profile');
            setStats(res.data);
        } catch (err) {
            console.error("Failed to fetch profile:", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin"></div>
        </div>
    );

    if (!stats) return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-20 h-20 bg-white/5 rounded-[2rem] flex items-center justify-center text-slate-600 mb-6 font-bold">
                <User size={40} />
            </div>
            <h2 className="text-2xl font-black text-white mb-2 tracking-tight">No Insights Yet</h2>
            <p className="text-slate-500 mb-8 max-w-sm text-sm font-medium">Maya hasn't analyzed any sessions for your profile. Complete your first technical session to build your data profile.</p>
            <Link to="/dashboard" className="px-8 py-4 bg-pink-500 text-white font-black rounded-2xl hover:scale-105 transition-all shadow-xl shadow-pink-500/20">
                Initiate First Session
            </Link>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-950 text-white pt-28 pb-20 px-6 overflow-hidden relative">
            {/* Background Glows */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-pink-500/10 blur-[150px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 blur-[150px] rounded-full" />
            </div>

            <div className="max-w-6xl mx-auto relative z-10">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row items-center gap-8 mb-16">
                    <div className="relative">
                        <div className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-tr from-pink-600 to-rose-400 flex items-center justify-center shadow-2xl">
                            <User size={60} className="text-white" />
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-emerald-500 p-2 rounded-full border-4 border-slate-950">
                            <CheckCircle size={16} className="text-white" />
                        </div>
                    </div>
                    <div className="text-center md:text-left">
                        <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                            <span className="px-3 py-1 bg-pink-500/10 text-pink-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-pink-500/20">
                                Verified Candidate
                            </span>
                        </div>
                        <h1 className="text-5xl font-black mb-2 tracking-tighter">
                            {user?.username || 'Puneeth'}
                        </h1>
                        <p className="text-slate-400 font-medium">
                            {user?.email} • Intelligence Tier: <span className="text-pink-400 font-bold">Premium</span>
                        </p>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    <ProfileCard 
                        icon={Activity} 
                        title="Global Mastery" 
                        value={`${stats?.avg_overall || 0}/10`} 
                        subtitle="Aggregate session excellence"
                        colorClass="bg-pink-500"
                    />
                    <ProfileCard 
                        icon={Target} 
                        title="Technical Depth" 
                        value={`${stats?.avg_tech || 0}/10`} 
                        subtitle="Code & Logic proficiency"
                        colorClass="bg-blue-500"
                    />
                    <ProfileCard 
                        icon={Award} 
                        title="Soft Skills" 
                        value={`${stats?.avg_comm || 0}/10`} 
                        subtitle="Communication & Clarity"
                        colorClass="bg-emerald-500"
                    />
                    <ProfileCard 
                        icon={Clock} 
                        title="Completed" 
                        value={stats?.total_interviews || 0} 
                        subtitle="Full Technical Sessions"
                        colorClass="bg-orange-500"
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Insights Column */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Resume Insights */}
                        <motion.div 
                            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                            className="glass-dark rounded-[3rem] p-10 border border-white/5"
                        >
                            <h3 className="text-2xl font-black mb-8 flex items-center gap-4">
                                <FileText className="text-pink-500" /> Resume <span className="text-slate-500">Master Insights</span>
                            </h3>
                            <div className="space-y-4">
                                {stats?.resume_tips?.length > 0 ? (
                                    stats.resume_tips.map((tip, i) => (
                                        <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 group hover:border-pink-500/30 transition-all">
                                            <div className="w-8 h-8 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center text-xs font-black">
                                                {i + 1}
                                            </div>
                                            <p className="text-slate-300 font-medium text-sm">{tip}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-slate-500 italic text-center py-8">No resume optimizations recorded yet. Complete an interview to generate insights.</p>
                                )}
                            </div>
                        </motion.div>

                        {/* Recent History */}
                        <motion.div 
                            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
                            className="glass-dark rounded-[3rem] p-10 border border-white/5"
                        >
                            <h3 className="text-2xl font-black mb-8 flex items-center gap-4">
                                <Clock className="text-blue-500" /> Session <span className="text-slate-500">History</span>
                            </h3>
                            <div className="space-y-4">
                                {stats?.history?.length > 0 ? (
                                    stats.history.map((item) => (
                                        <Link 
                                            key={item.id} to={`/results/${item.id}`}
                                            className="flex items-center justify-between p-6 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group"
                                        >
                                            <div className="flex items-center gap-6">
                                                <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-pink-400 transition-colors">
                                                    <BrainCircuit size={24} />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-lg text-white">{item.topic} Session</h4>
                                                    <p className="text-slate-500 text-xs font-medium">{new Date(item.date).toLocaleDateString()} • {item.level} Level</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-black text-white group-hover:text-pink-400 transition-colors">
                                                    {item.score}/10
                                                </div>
                                                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Score Captured</div>
                                            </div>
                                        </Link>
                                    ))
                                ) : (
                                    <p className="text-slate-500 italic text-center py-8">No history found.</p>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    {/* Sidebar Stats */}
                    <div className="space-y-8">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                            className="glass-dark rounded-[3rem] p-10 border border-pink-500/20 text-center relative overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-pink-500/[0.03] -z-10" />
                            <TrendingUp size={48} className="text-pink-500 mx-auto mb-6" />
                            <h4 className="text-xl font-black mb-2">Growth Vector</h4>
                            <p className="text-slate-400 text-sm font-medium mb-8">You have completed {stats?.total_interviews} sessions. Your technical score is trending <span className="text-emerald-400">upwards</span>.</p>
                            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden mb-2">
                                <motion.div 
                                    initial={{ width: 0 }} animate={{ width: `${(stats?.avg_overall || 0) * 10}%` }}
                                    className="h-full bg-pink-500 rounded-full shadow-[0_0_15px_rgba(236,72,153,0.5)]"
                                />
                            </div>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Global Ranking: Top 15%</p>
                        </motion.div>

                        <div className="glass-dark rounded-[3rem] p-8 border border-white/5">
                            <h4 className="text-sm font-black text-slate-400 mb-6 uppercase tracking-widest flex items-center gap-2">
                                <Star size={16} className="text-yellow-500" /> Skill Badges
                            </h4>
                            <div className="flex flex-wrap gap-3">
                                {['Python Master', 'DSA Expert', 'System Architect'].map(badge => (
                                    <span key={badge} className="px-4 py-2 rounded-xl bg-white/5 text-slate-300 text-[10px] font-black uppercase tracking-widest border border-white/10">
                                        {badge}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
