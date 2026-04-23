import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Cpu, History, LineChart, ArrowRight, Upload, PlayCircle, CheckCircle, Clock, X, BrainCircuit, Sparkles, User, Briefcase, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TOPICS = ['Python', 'Java', 'DSA', 'System Design', 'React', 'Node.js'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const DashboardCard = ({ icon: Icon, title, description, badge, onClick, primary = false }) => (
  <motion.div
    whileHover={{ y: -8, scale: 1.02 }}
    onClick={onClick}
    className={`glass-dark cursor-pointer p-8 rounded-[2.5rem] border border-white/5 flex flex-col justify-between h-full group relative overflow-hidden transition-all duration-500`}
  >
    {primary && <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 blur-[50px] -z-10" />}
    <div>
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 transition-all duration-500 shadow-lg ${primary ? 'bg-pink-600 text-white shadow-pink-600/20' : 'bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-pink-400'}`}>
        <Icon size={30} />
      </div>
      {badge && (
        <span className="inline-block px-3 py-1 mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-pink-400 bg-pink-500/10 rounded-full border border-pink-500/20">
          {badge}
        </span>
      )}
      <h3 className="text-2xl font-black mb-3 text-white tracking-tight">{title}</h3>
      <p className="text-slate-400 font-medium leading-relaxed mb-8 text-sm">{description}</p>
    </div>
    <div className={`flex items-center gap-2 font-bold text-sm ${primary ? 'text-pink-400' : 'text-slate-500 group-hover:text-pink-400'} transition-all`}>
      <span>Initiate Session</span>
      <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
    </div>
  </motion.div>
);

const Modal = ({ onClose, children }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="w-full max-w-lg glass-dark border border-white/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden"
    >
        <div className="absolute top-0 right-0 w-48 h-48 bg-pink-500/5 blur-[80px] -z-10" />
      <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full">
        <X size={24} />
      </button>
      {children}
    </motion.div>
  </div>
);

const Dashboard = () => {
  const [showResumeMode, setShowResumeMode] = useState(false);
  const [showPracticeMode, setShowPracticeMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [file, setFile] = useState(null);
  const [resumeStatus, setResumeStatus] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState('Python');
  const [selectedLevel, setSelectedLevel] = useState('Intermediate');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchResumeStatus();
    fetchHistory();
  }, []);

  const fetchResumeStatus = async () => {
    try {
      const res = await api.get('/resume/status');
      setResumeStatus(res.data);
    } catch {}
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/interview/history');
      setHistory(res.data || []);
    } catch {} finally {
      setHistoryLoading(false);
    }
  };

  const handleResumeUpload = async () => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.post('/resume/upload', formData);
      fetchResumeStatus();
      setFile(null);
      setShowResumeMode(false);
      startInterview('Resume');
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setUploading(false);
    }
  };

  const startInterview = async (mode, topic = null, level = null) => {
    setStarting(true);
    try {
      const res = await api.post('/interview/start', { mode, topic, level });
      navigate(`/interview/${res.data.interview_id}`, {
        state: { firstQuestion: res.data.first_question, mode, topic, level }
      });
    } catch (err) {
      alert('Failed to start interview: ' + (err.response?.data?.detail || err.message));
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-24 pb-12 px-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Dynamic Background Elements */}
        <div className="fixed inset-0 pointer-events-none">
            <div className="absolute top-[10%] right-[10%] w-[500px] h-[500px] bg-pink-500/5 blur-[120px] rounded-full animate-pulse" />
            <div className="absolute bottom-[10%] left-[10%] w-[400px] h-[400px] bg-blue-500/5 blur-[100px] rounded-full" />
        </div>

        {/* Hero Section */}
        <div className="mb-16 flex flex-col md:flex-row justify-between items-end gap-8 relative z-10">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-2 text-pink-500 font-black uppercase tracking-[0.4em] text-[10px] mb-4">
                <Sparkles size={14} /> Intelligence Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">
              Welcome, <span className="bg-gradient-to-r from-pink-500 to-rose-400 bg-clip-text text-transparent">{user?.username || 'Candidate'}</span>
            </h1>
            <p className="text-slate-400 font-medium text-lg max-w-xl leading-relaxed">
              Maya is ready to analyze your technical prowess. Select a mode to begin your premium session.
            </p>
          </motion.div>
          
          <div className="flex gap-4">
              <div className="glass-dark px-6 py-4 rounded-3xl border border-white/5 flex items-center gap-4">
                 <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                    <User size={20} />
                 </div>
                 <div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest leading-none mb-1">Status</p>
                    <p className="font-bold text-sm text-emerald-400">Premium Member</p>
                 </div>
              </div>
          </div>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20 relative z-10">
          <DashboardCard
            icon={FileText}
            title="Resume Engine"
            description="Maya extracts knowledge from your PDF/DOCX to simulate a deep, experience-based technical screening."
            badge="Personalized"
            primary={true}
            onClick={() => setShowResumeMode(true)}
          />
          <DashboardCard
            icon={BrainCircuit}
            title="Skill Lab"
            description="Battle-test your knowledge on specific technologies with adaptive difficulty levels and instant feedback."
            badge="Targeted"
            onClick={() => setShowPracticeMode(true)}
          />
          <DashboardCard
            icon={History}
            title="Performance"
            description="Track your growth across technical and soft skill domains with deep observability logs and scoring."
            onClick={() => document.getElementById('history-section')?.scrollIntoView({ behavior: 'smooth' })}
          />
        </div>

        {/* Resume Status Banner */}
        <AnimatePresence>
            {resumeStatus?.has_resume && (
            <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="mb-16 p-8 glass-dark border border-emerald-500/20 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden"
            >
                <div className="absolute inset-0 bg-emerald-500/[0.02] -z-10" />
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 shadow-inner">
                        <CheckCircle size={32} />
                    </div>
                    <div>
                        <h4 className="text-xl font-bold text-white mb-1">Knowledge Base Indexed</h4>
                        <p className="text-slate-400 text-sm font-medium">
                            <span className="text-emerald-400 font-bold">{resumeStatus?.filename || 'Resume'}</span> • {resumeStatus?.chunk_count || 0} high-density vectors ready for RAG.
                        </p>
                    </div>
                </div>
                <button 
                    onClick={() => startInterview('Resume')}
                    className="px-8 py-4 bg-emerald-500 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 hover:scale-105 transition-all shadow-xl shadow-emerald-500/20"
                >
                    <PlayCircle size={20} /> Re-analyze Resume
                </button>
            </motion.div>
            )}
        </AnimatePresence>

        {/* History Section */}
        <div id="history-section" className="relative z-10">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-black text-white flex items-center gap-4">
                <LineChart size={32} className="text-pink-500" /> Progression <span className="text-slate-500 font-medium">History</span>
            </h2>
          </div>

          {historyLoading ? (
            <div className="flex justify-center py-20">
              <div className="w-12 h-12 border-4 border-white/5 border-t-pink-500 rounded-full animate-spin"></div>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-24 glass-dark rounded-[3rem] border border-white/5">
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                <Cpu size={40} className="text-slate-600" />
              </div>
              <p className="text-slate-500 font-bold text-lg mb-8">No session data found. Initiate your first session above.</p>
              <button onClick={() => setShowPracticeMode(true)} className="px-8 py-4 bg-white/5 text-white font-bold rounded-2xl border border-white/10 hover:bg-white/10 transition-all">
                Quick Start Practice
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {history.map((item) => (
                <motion.div 
                    key={item.interview_id} whileHover={{ y: -5 }}
                    className="glass-dark cursor-pointer p-6 rounded-3xl border border-white/5 hover:border-pink-500/30 transition-all group"
                    onClick={() => navigate(`/results/${item.interview_id}`)}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${item.mode === 'Resume' ? 'bg-pink-500 text-white' : 'bg-blue-500 text-white'}`}>
                      {item.mode}
                    </span>
                    <div className="text-slate-500 group-hover:text-pink-400 transition-colors">
                        <ArrowRight size={18} />
                    </div>
                  </div>
                  <h4 className="font-bold text-white text-lg mb-4 truncate italic">
                    {item.topic ? `${item.topic} Session` : 'Experience Analysis'}
                  </h4>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <div className="flex items-center gap-2 text-slate-500">
                        <Clock size={14} />
                        <span>{item.started_at ? new Date(item.started_at).toLocaleDateString() : 'Recent'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-pink-400">
                        <Activity size={14} />
                        <span>{item.question_count || 0} Questions</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resume Upload Modal */}
      <AnimatePresence>
        {showResumeMode && (
            <Modal onClose={() => setShowResumeMode(false)}>
            <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 bg-pink-500/10 rounded-2xl flex items-center justify-center text-pink-400">
                    <FileText size={24} />
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">Resume Mode</h2>
            </div>
            <p className="text-slate-400 text-sm font-medium mb-8 leading-relaxed">Maya will ingest your career history to generate highly relevant technical scenarios.</p>

            <div className="border-2 border-dashed border-white/5 rounded-[2rem] p-10 text-center mb-8 bg-white/5 hover:border-pink-500/40 transition-all group">
                <Upload size={40} className="mx-auto text-slate-500 group-hover:text-pink-500 transition-colors mb-4" />
                <input type="file" id="resume-upload" className="hidden" accept=".pdf,.docx" onChange={(e) => setFile(e.target.files[0])} />
                <label htmlFor="resume-upload" className="cursor-pointer block">
                <span className="text-white font-bold block mb-1">{file ? file.name : 'Select Career Artifact'}</span>
                {!file && <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">PDF or DOCX • SECURE</p>}
                </label>
            </div>

            <div className="flex gap-4">
                <button
                onClick={file ? handleResumeUpload : () => { setShowResumeMode(false); startInterview('Resume'); }}
                disabled={uploading || starting || (!file && !resumeStatus?.has_resume)}
                className="flex-1 py-4 bg-gradient-to-r from-pink-600 to-rose-500 text-white font-black rounded-2xl shadow-xl shadow-pink-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                {uploading ? 'INGESTING...' : starting ? 'INITIALIZING...' : file ? 'Process & Start' : 'Start with History'}
                </button>
            </div>
            </Modal>
        )}
      </AnimatePresence>

      {/* Practice Mode Modal */}
      <AnimatePresence>
        {showPracticeMode && (
            <Modal onClose={() => setShowPracticeMode(false)}>
            <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400">
                    <BrainCircuit size={24} />
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">Skill Lab</h2>
            </div>
            <p className="text-slate-400 text-sm font-medium mb-10">Configure your training environment for specialized practice.</p>

            <div className="space-y-8 mb-10">
                <div>
                <label className="block text-[10px] font-black text-slate-500 mb-4 uppercase tracking-[0.3em]">Core Technology</label>
                <div className="grid grid-cols-2 gap-3">
                    {TOPICS.map(topic => (
                    <button
                        key={topic}
                        onClick={() => setSelectedTopic(topic)}
                        className={`px-4 py-3 rounded-2xl border font-bold text-sm transition-all ${selectedTopic === topic ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-500 hover:text-white'}`}
                    >
                        {topic}
                    </button>
                    ))}
                </div>
                </div>

                <div>
                <label className="block text-[10px] font-black text-slate-500 mb-4 uppercase tracking-[0.3em]">Complexity Level</label>
                <div className="flex gap-3">
                    {LEVELS.map(level => (
                    <button
                        key={level}
                        onClick={() => setSelectedLevel(level)}
                        className={`flex-1 px-4 py-3 rounded-2xl border font-bold text-sm transition-all ${selectedLevel === level ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-500 hover:text-white'}`}
                    >
                        {level}
                    </button>
                    ))}
                </div>
                </div>
            </div>

            <button
                onClick={() => { setShowPracticeMode(false); startInterview('Practice', selectedTopic, selectedLevel); }}
                disabled={starting}
                className="w-full py-5 bg-white text-slate-950 font-black rounded-2xl shadow-2xl flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
            >
                <PlayCircle size={24} />
                {starting ? 'PREPARING...' : `Launch ${selectedTopic} Session`}
            </button>
            </Modal>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
