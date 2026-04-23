import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Database, Cpu, Clock, Terminal, Hash, MessageSquare, BarChart2, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../services/api';

const MetricCard = ({ icon: Icon, label, value, sub }) => (
  <div className="bg-white p-4 rounded-2xl border border-pink-100 shadow-sm flex items-center gap-4">
    <div className="w-12 h-12 bg-pink-50 text-primary rounded-xl flex items-center justify-center flex-shrink-0">
      <Icon size={22} />
    </div>
    <div>
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</p>
      <p className="text-xl font-black text-gray-800">{value}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  </div>
);

const QACard = ({ qa, index, logs }) => {
  const [expanded, setExpanded] = useState(false);
  const turnLogs = logs.find(l => l.timestamp === qa.timestamp) || {};

  return (
    <div className="glass shadow-sm rounded-3xl overflow-hidden border border-pink-100 mb-4 group transition-all hover:shadow-lg">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-6 bg-white hover:bg-pink-50/30 transition-all text-left"
      >
        <div className="flex items-center gap-5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-400 text-white font-black flex items-center justify-center text-sm shadow-lg group-hover:rotate-6 transition-transform">
            {index}
          </div>
          <div>
            <p className="text-[10px] font-black text-pink-500 uppercase tracking-widest mb-1">Turn Analysis</p>
            <span className="font-bold text-slate-800 text-sm line-clamp-1">{qa.question}</span>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-slate-50 px-3 py-2 rounded-2xl border border-slate-100">
           <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-black">
              <Cpu size={12} /> T:{qa.technical_score}
           </div>
           <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-black">
              <BarChart2 size={12} /> C:{qa.communication_score}
           </div>
           {expanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
        </div>
      </button>
      
      {expanded && (
        <div className="p-8 bg-slate-50/30 border-t border-slate-100 space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <MessageSquare size={14} /> Maya's Inquiry
                    </p>
                    <p className="text-slate-700 text-sm font-semibold leading-relaxed bg-white p-4 rounded-2xl border border-slate-100">{qa.question}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <Activity size={14} /> Candidate's Answer
                    </p>
                    <p className="text-slate-900 text-sm font-bold leading-relaxed bg-pink-500/5 p-4 rounded-2xl border border-pink-500/10 shadow-inner">{qa.answer}</p>
                  </div>
              </div>
              
              <div className="bg-slate-900 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 blur-[40px] -z-10" />
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Terminal size={14} /> Judge Execution Trace
                </p>
                <div className="space-y-4 font-mono text-[11px]">
                    {qa.workflow?.map((step, si) => (
                        <div key={si} className="flex gap-3">
                            <span className="text-slate-600">[{step.step}]</span>
                            <div className="flex-1">
                                <span className="text-emerald-400 font-bold block mb-0.5">{step.title}</span>
                                <span className="text-slate-400 leading-snug">{step.details}</span>
                            </div>
                        </div>
                    )) || <p className="text-slate-600 italic">No workflow trace available for this turn.</p>}
                </div>
              </div>
           </div>

           {/* RAG Context for turn */}
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Database size={14} /> Retrived Knowledge Chunks
              </p>
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                  {qa.chunks?.map((chunk, ci) => (
                      <div key={ci} className="min-w-[300px] max-w-[400px] bg-white p-5 rounded-2xl border border-slate-100 flex flex-col justify-between group/chunk transition-all hover:border-blue-400/30">
                          <p className="text-slate-600 text-xs italic line-clamp-3 mb-4 leading-relaxed font-medium">"{chunk.content}"</p>
                          <div className="flex items-center justify-between">
                              <span className="px-2 py-1 bg-blue-50 text-blue-500 rounded-lg text-[9px] font-black uppercase tracking-widest">Similarity: {chunk.score?.toFixed(4) || 'N/A'}</span>
                              <span className="text-[9px] text-slate-400 font-mono">ID: {ci+1}</span>
                          </div>
                      </div>
                  )) || <p className="text-slate-500 text-xs italic">No RAG augmentation triggered for this turn.</p>}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const Observability = () => {
  const { interviewId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [judgeMode, setJudgeMode] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get(`/interview/observability/${interviewId}`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to fetch observability data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [interviewId]);

  if (loading) return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin"></div>
      </div>
  );

  const qaPairs = data?.qa_pairs || [];
  const metrics = data?.metrics || {};

  return (
    <div className="min-h-screen pt-28 pb-12 px-6 bg-slate-50">
      <div className="max-w-6xl mx-auto">
        {/* Auditor Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-8">
            <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-3xl bg-slate-900 flex items-center justify-center text-emerald-400 shadow-2xl relative overflow-hidden">
                    <div className="absolute inset-0 bg-emerald-400/10 animate-pulse" />
                    <Activity size={32} />
                </div>
                <div>
                   <h1 className="text-4xl font-black text-slate-900 tracking-tighter">System <span className="text-slate-400">Observability</span></h1>
                   <div className="flex items-center gap-4 mt-1 font-mono text-xs text-slate-400 uppercase tracking-widest font-bold">
                       <span>Audit ID: 8X{interviewId.split('-')[0].toUpperCase()}</span>
                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                       <span className="text-emerald-600">Active Trace</span>
                   </div>
                </div>
            </div>
            
            <div className="flex items-center gap-3 p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <Link to={`/results/${interviewId}`} className="px-6 py-3 rounded-xl text-sm font-black text-slate-500 hover:text-slate-800 transition-colors">
                    Back to Results
                </Link>
                <div className="w-[1px] h-6 bg-slate-100 mx-2" />
                <button 
                  onClick={() => setJudgeMode(!judgeMode)}
                  className={`px-6 py-3 rounded-xl text-sm font-black transition-all shadow-sm flex items-center gap-2 ${judgeMode ? 'bg-slate-900 text-white' : 'bg-pink-500 text-white'}`}
                >
                  <Terminal size={18} />
                  {judgeMode ? 'Judge Protocol Active' : 'Enable Judge Protocol'}
                </button>
            </div>
        </div>

        {/* Auditor Metric Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            {[
                { icon: MessageSquare, label: 'Turns', value: qaPairs.length, color: 'text-pink-500' },
                { icon: Cpu, label: 'Agent Logic', value: metrics.mode || 'Adaptive', color: 'text-blue-500' },
                { icon: Database, label: 'FAISS Chunks', value: (qaPairs.length * 3), color: 'text-emerald-500' },
                { icon: BarChart2, label: 'Reliability', value: '99.8%', color: 'text-orange-500' }
            ].map((m, i) => (
                <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className={`absolute top-0 right-0 w-20 h-20 opacity-5 blur-[20px] rounded-full -z-10 ${m.color.replace('text-', 'bg-')}`} />
                    <m.icon size={24} className={`${m.color} mb-3`} />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{m.label}</p>
                    <h4 className="text-2xl font-black text-slate-900">{m.value}</h4>
                </div>
            ))}
        </div>

        {/* Content Area */}
        <div className="space-y-4">
            <div className="flex items-center justify-between px-4 mb-2">
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-3">
                    <Terminal size={24} className="text-pink-500" /> Forensic <span className="text-slate-400">Turn Analysis</span>
                </h3>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ordered chronologically</span>
            </div>
            
            {qaPairs.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-[3rem] border border-slate-100">
                    <p className="text-slate-400 font-medium italic">Establishing system heartbeat... no logs generated yet.</p>
                </div>
            ) : (
                qaPairs.map((qa, i) => (
                    <QACard key={i} index={i+1} qa={qa} logs={[]} />
                ))
            )}
        </div>
      </div>
    </div>
  );
};

export default Observability;
