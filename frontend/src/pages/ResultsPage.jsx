import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, AlertTriangle, Briefcase, Activity, LayoutDashboard, Star, Target, Compass, Award, ExternalLink, BookOpen, Building2, RefreshCw, FileText, Cpu } from 'lucide-react';
import api from '../services/api';

const ScoreRing = ({ score, label, colorClass, icon: Icon }) => {
  const pct = Math.min(Math.max((score / 10) * 100, 0), 100);
  return (
    <div className="flex flex-col items-center group">
      <div className="relative w-28 h-28 mb-4 group-hover:scale-110 transition-transform duration-500">
        <svg viewBox="0 0 36 36" className="w-28 h-28 transform -rotate-90">
          <path className="text-white/5" strokeWidth="2.5" stroke="currentColor" fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          <path className={colorClass} strokeDasharray={`${pct}, 100`} strokeWidth="3"
            strokeLinecap="round" stroke="currentColor" fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-white">{score}</span>
        </div>
      </div>
      <span className="font-bold text-slate-400 text-[10px] uppercase tracking-[0.2em]">{label}</span>
    </div>
  );
};

const ResultsPage = () => {
  const { interviewId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [jobs, setJobs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        const [resResults, resJobs] = await Promise.all([
          api.get(`/interview/results/${interviewId}`),
          api.get('/jobs/recommend')
        ]);
        setResults(resResults.data);
        setJobs(resJobs.data);
      } catch (err) {
        setError('Analysis incomplete. Please try again or check your dashboard.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadAllData();
  }, [interviewId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 gap-6">
        <div className="relative w-24 h-24">
            <div className="absolute inset-0 border-4 border-pink-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-pink-500 rounded-full animate-spin"></div>
        </div>
        <div className="text-center">
            <h2 className="text-white font-bold text-xl mb-1">Maya is Analyzing...</h2>
            <p className="text-slate-500 text-sm font-medium">Crunching your technical data & communication patterns</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 px-6 text-center">
        <div className="w-20 h-20 bg-rose-500/10 rounded-3xl flex items-center justify-center text-rose-500 mb-6">
            <AlertTriangle size={40} />
        </div>
        <h2 className="text-2xl font-black text-white mb-2">Analysis Inaccessible</h2>
        <p className="text-slate-400 max-w-md mb-8">{error || 'This interview report is currently unavailable or being processed.'}</p>
        <button onClick={() => navigate('/dashboard')} className="px-8 py-4 bg-white text-slate-950 font-black rounded-2xl hover:scale-105 transition-all">
            Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-24 pb-20 px-6 overflow-x-hidden">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center gap-2 text-pink-500 font-bold uppercase tracking-[0.3em] text-[10px] mb-3">
                    <Award size={14} /> Interview Success
                </div>
                <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-none">
                    Performance <span className="bg-gradient-to-r from-pink-500 to-rose-400 bg-clip-text text-transparent">Report.</span>
                </h1>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="flex gap-3">
                <button onClick={() => navigate('/dashboard')} className="px-6 py-3 glass-dark rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-white/10 transition-all">
                    <LayoutDashboard size={18} /> Dashboard
                </button>
                <Link to={`/observability/${interviewId}`} className="px-6 py-3 bg-white text-slate-950 rounded-2xl font-bold text-sm flex items-center gap-2 hover:scale-105 transition-all">
                    <Activity size={18} /> Deep Logs
                </Link>
            </motion.div>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
            {/* Score Breakdown */}
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="lg:col-span-8 glass-dark rounded-[2.5rem] p-8 border border-white/5 flex flex-col md:flex-row items-center gap-12"
            >
                <div className="flex-1 text-center md:text-left">
                    <h3 className="text-xl font-bold mb-4">Executive Summary</h3>
                    <p className="text-slate-400 font-medium leading-relaxed italic">
                        "{results?.improvement_plan || "Your performance showed strong potential in your chosen domain. Focus on articulating complex technical trade-offs more clearly."}"
                    </p>
                </div>
                <div className="flex gap-8">
                    <ScoreRing score={results?.technical_score || 0} label="Technical" colorClass="text-pink-500" />
                    <ScoreRing score={results?.communication_score || 0} label="Soft Skills" colorClass="text-indigo-400" />
                </div>
            </motion.div>

            {/* Readiness Card */}
            <motion.div 
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="lg:col-span-4 bg-gradient-to-br from-pink-500 to-rose-600 rounded-[2.5rem] p-8 shadow-2xl shadow-pink-500/20 flex flex-col items-center justify-center text-center"
            >
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-4">
                    <Target size={32} className="text-white" />
                </div>
                <h3 className="text-lg font-bold text-white/80 mb-1">Job Readiness</h3>
                <div className="text-6xl font-black text-white mb-4 italic leading-none">{results?.job_readiness || '75%'}</div>
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest">Market Ready</p>
            </motion.div>
        </div>

        {/* Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {/* Strengths */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-dark rounded-[2rem] p-8 border border-white/5">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-3 text-emerald-400">
                    <CheckCircle size={20} /> Domain Strengths
                </h3>
                <div className="space-y-3">
                    {(results?.strengths || []).map((s, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
                            <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center flex-shrink-0 text-[10px] font-black mt-0.5">✓</div>
                            <p className="text-slate-300 text-sm font-medium">{s}</p>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Weaknesses */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-dark rounded-[2rem] p-8 border border-white/5">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-3 text-rose-400">
                    <AlertTriangle size={20} /> Optimization Gaps
                </h3>
                <div className="space-y-3">
                    {(results?.weaknesses || []).map((w, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10">
                            <div className="w-5 h-5 rounded-full bg-rose-500 text-slate-950 flex items-center justify-center flex-shrink-0 text-[10px] font-black mt-0.5">!</div>
                            <p className="text-slate-300 text-sm font-medium">{w}</p>
                        </div>
                    ))}
                </div>
            </motion.div>
        </div>

        {/* Career Recommendations Section */}
        <div className="mb-12">
            <div className="flex items-center gap-4 mb-8">
                <div className="h-px flex-1 bg-white/10"></div>
                <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Compass size={28} className="text-pink-500" /> Career <span className="text-slate-400">Pathfinder</span>
                </h2>
                <div className="h-px flex-1 bg-white/10"></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Target Roles */}
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {jobs?.recommended_roles?.map((role, i) => (
                        <motion.div 
                            key={i} 
                            whileHover={{ y: -5 }}
                            className="p-6 glass-dark border border-white/5 rounded-3xl group"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-pink-500/10 rounded-2xl text-pink-400">
                                    <Briefcase size={24} />
                                </div>
                                <div className="px-3 py-1 rounded-full bg-white/5 text-[10px] font-bold text-slate-400 group-hover:text-white transition-colors">
                                    TOP MATCH
                                </div>
                            </div>
                            <h4 className="text-lg font-bold text-white mb-2">{role.title}</h4>
                            <p className="text-slate-400 text-xs leading-relaxed font-medium">
                                {role.reason}
                            </p>
                        </motion.div>
                    ))}
                </div>

                {/* Top Companies & Skills */}
                <div className="space-y-6">
                    <div className="glass-dark rounded-[2rem] p-6 border border-white/5">
                        <h4 className="text-sm font-bold text-white/50 mb-4 uppercase tracking-widest flex items-center gap-2">
                            <Building2 size={16} /> Target Labs
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {jobs?.top_companies?.map((c, i) => (
                                <span key={i} className="px-3 py-1.5 rounded-xl bg-white/5 text-xs font-bold text-slate-300 border border-white/10">
                                    {c}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="glass-dark rounded-[2rem] p-6 border border-white/5">
                        <h4 className="text-sm font-bold text-white/50 mb-4 uppercase tracking-widest flex items-center gap-2">
                            <Star size={16} /> High Priority Skills
                        </h4>
                        <div className="space-y-2">
                            {jobs?.skills_to_improve?.map((s, i) => (
                                <div key={i} className="flex items-center gap-3 text-slate-400 text-xs font-bold">
                                    <div className="w-1.5 h-1.5 rounded-full bg-pink-500" />
                                    {s}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Resume Optimization Section */}
        <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="mb-12 glass-dark rounded-[3rem] p-10 border border-pink-500/10 relative overflow-hidden"
        >
            <div className="absolute top-0 right-0 w-80 h-80 bg-pink-500/5 blur-[120px] -z-10" />
            <h3 className="text-2xl font-black mb-8 flex items-center gap-4">
                <FileText size={30} className="text-pink-500" /> Resume <span className="text-slate-500">Optimization</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <p className="text-slate-400 font-medium text-sm leading-relaxed mb-6">
                        Maya has analyzed your experience against your performance. These are the critical enhancements recommended for your professional profile.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        {results?.resume_improvements?.map((tip, i) => (
                            <div key={i} className="flex items-start gap-4 p-5 rounded-[2rem] bg-white/5 border border-white/5 hover:border-pink-500/20 transition-all flex-1 min-w-[280px]">
                                <div className="w-8 h-8 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center flex-shrink-0 text-xs font-black">
                                    {i+1}
                                </div>
                                <p className="text-slate-200 text-sm font-semibold leading-snug">{tip}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="hidden md:flex items-center justify-center">
                    <div className="relative group">
                        <div className="absolute -inset-4 bg-gradient-to-tr from-pink-500 to-indigo-500 rounded-[2.5rem] blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                        <div className="relative glass-dark p-8 rounded-[2.5rem] border border-white/10 flex flex-col items-center">
                             <div className="w-20 h-20 bg-pink-500/10 rounded-3xl flex items-center justify-center text-pink-500 mb-6 group-hover:rotate-6 transition-transform">
                                <Cpu size={40} />
                             </div>
                             <p className="text-white font-black text-center text-lg mb-2">RAG Sync Complete</p>
                             <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Profile Indexed by Vector Engine</p>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>

        {/* Detailed Roadmap */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-dark rounded-[3rem] p-10 border border-white/5 relative overflow-hidden mb-12">
            <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/5 blur-[100px] -z-10" />
            
            <h3 className="text-2xl font-black mb-10 flex items-center gap-4">
                <BookOpen size={30} className="text-pink-500" /> Mastery <span className="text-slate-500">Roadmap</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {jobs?.learning_roadmap?.map((phase, i) => (
                    <div key={i} className="relative">
                        {i < 2 && <div className="hidden md:block absolute top-8 -right-4 w-8 h-px bg-white/10" />}
                        <div className="flex flex-col gap-4">
                            <div className="w-10 h-10 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center font-black text-sm">
                                0{i + 1}
                            </div>
                            <div>
                                <h4 className="font-bold text-white mb-3 text-lg">{phase.phase}</h4>
                                <div className="space-y-2">
                                    {phase.topics.map((topic, j) => (
                                        <div key={j} className="text-slate-400 text-sm font-medium flex gap-2">
                                            <span className="text-pink-500/40">•</span>
                                            {topic}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </motion.div>

        {/* Action Bar */}
        <div className="flex justify-center">
             <Link to="/dashboard" className="px-12 py-5 bg-gradient-to-r from-pink-600 to-rose-500 text-white font-black rounded-3xl shadow-2xl shadow-pink-600/40 hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
                <RefreshCw size={22} /> Start New Session
             </Link>
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
