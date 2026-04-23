import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainCircuit, StopCircle, MessageSquare, Volume2, VolumeX } from 'lucide-react';
import api from '../services/api';
import Avatar from '../components/Avatar';

const STAGES = {
    IDLE: 'IDLE',
    ASKING: 'ASKING',
    LISTENING: 'LISTENING',
    THINKING: 'THINKING'
};

const InterviewPage = () => {
  const { interviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [status, setStatus] = useState(STAGES.IDLE);
  const [messages, setMessages] = useState([]);
  const [showChat, setShowChat] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [error, setError] = useState(null);
  const [ttsReady, setTtsReady] = useState(false);

  // Use a ref to track status so closures always see the latest value
  const statusRef = useRef(STAGES.IDLE);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const silenceStartRef = useRef(null);
  const loopRef = useRef(null);
  const watchdogRef = useRef(null);
  const messagesEndRef = useRef(null);
  const currentAudioRef = useRef(null);
  const firstQuestionRef = useRef(null);

  const { mode, topic } = location.state || {};

  // Keep statusRef in sync with status state
  const updateStatus = useCallback((newStatus) => {
    console.log(`[STATUS] ${statusRef.current} → ${newStatus}`);
    statusRef.current = newStatus;
    setStatus(newStatus);
  }, []);

  // Initial Setup
  useEffect(() => {
    if (location.state?.firstQuestion) {
      const firstMsg = { role: 'ai', content: location.state.firstQuestion };
      setMessages([firstMsg]);
      firstQuestionRef.current = location.state.firstQuestion;
      
      // Show the start button - user needs to click to enable audio
      setTtsReady(true);
    }
    
    return () => {
      cleanup();
      stopCurrentAudio();
    };
  }, []);

  const cleanup = () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
  };

  const stopCurrentAudio = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current.src = '';
      currentAudioRef.current = null;
    }
  };

  // User clicks "Start" to begin the interview (required for audio autoplay policy)
  const handleStartInterview = () => {
    setTtsReady(false);
    if (firstQuestionRef.current) {
      startMayaTurn(firstQuestionRef.current);
    }
  };

  const startMayaTurn = async (text) => {
      updateStatus(STAGES.ASKING);
      await speak(text);
  };

  // --- TTS ENGINE: Server-side Groq TTS with browser fallback ---
  const speak = async (text) => {
    try {
      // PRIMARY: Server-side TTS via Groq PlayAI
      console.log("[TTS] 🔊 Requesting server-side TTS...");
      const formData = new FormData();
      formData.append('text', text);
      
      const res = await api.post('/interview/speak', formData, {
        responseType: 'blob',
        timeout: 30000,
      });
      
      const audioBlob = res.data;
      console.log(`[TTS] ✅ Received ${audioBlob.size} bytes of audio`);
      
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.volume = 1.0;
      currentAudioRef.current = audio;
      
      return new Promise((resolve) => {
        audio.onended = () => {
          console.log("[TTS] ✅ Audio playback completed.");
          URL.revokeObjectURL(audioUrl);
          currentAudioRef.current = null;
          setTimeout(() => {
            updateStatus(STAGES.LISTENING);
            startRecording();
          }, 400);
          resolve();
        };
        
        audio.onerror = (e) => {
          console.error("[TTS] ❌ Audio playback error:", e);
          URL.revokeObjectURL(audioUrl);
          currentAudioRef.current = null;
          // Fallback to browser TTS
          speakBrowserFallback(text).then(resolve);
        };
        
        audio.play().catch((err) => {
          console.error("[TTS] ❌ Audio play() rejected:", err);
          // Fallback to browser TTS
          speakBrowserFallback(text).then(resolve);
        });
      });
      
    } catch (err) {
      console.warn("[TTS] ⚠️ Server TTS failed, using browser fallback:", err.message);
      return speakBrowserFallback(text);
    }
  };

  // FALLBACK: Browser speechSynthesis
  const speakBrowserFallback = async (text) => {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        console.error("[TTS-FALLBACK] speechSynthesis not available. Skipping to listening.");
        setTimeout(() => {
          updateStatus(STAGES.LISTENING);
          startRecording();
          resolve();
        }, 2000);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => 
        v.name.includes("Samantha") || 
        v.name.includes("Google US English") || 
        v.name.includes("Victoria") ||
        v.name.includes("Karen") ||
        (v.lang === 'en-US' && !v.name.includes("Google"))
      ) || voices.find(v => v.lang.startsWith('en'));
      
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      utterance.volume = 1.0;

      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(fallbackTimer);
        setTimeout(() => {
          updateStatus(STAGES.LISTENING);
          startRecording();
        }, 400);
        resolve();
      };

      utterance.onend = () => {
        console.log("[TTS-FALLBACK] Browser speech ended.");
        done();
      };
      utterance.onerror = (e) => {
        console.error("[TTS-FALLBACK] Error:", e.error);
        done();
      };

      window.speechSynthesis.speak(utterance);
      console.log("[TTS-FALLBACK] Using browser speechSynthesis.");

      // Chrome resume workaround
      const resumeInterval = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10000);

      const fallbackTimer = setTimeout(() => {
        clearInterval(resumeInterval);
        window.speechSynthesis.cancel();
        done();
      }, Math.max(text.length * 120, 10000));
      
      utterance.onend = () => {
        clearInterval(resumeInterval);
        done();
      };
    });
  };

  // --- RECORDING & SILENCE DETECTION ---
  const startRecording = async () => {
    try {
      console.log("[REC] 🎙️ Requesting microphone...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyserRef.current = analyser;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        console.log("[REC] Recording stopped.");
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size > 8000) { 
            console.log(`[REC] Audio: ${audioBlob.size} bytes. Processing...`);
            processAudio(audioBlob);
        } else {
            console.log(`[REC] Too small (${audioBlob.size}b). Fallback question.`);
            startMayaTurn("Good answer. Now tell me about your recent project and the technical challenges you faced there.");
        }
        stream.getTracks().forEach(track => track.stop());
        if (audioContext.state !== 'closed') audioContext.close();
      };

      mediaRecorder.start();
      silenceStartRef.current = Date.now();
      console.log("[REC] ✅ Recording started. Detecting silence...");
      
      // Silence detection using statusRef (fixes stale closure bug)
      const checkSilence = () => {
        if (statusRef.current !== STAGES.LISTENING) return;
        const buffer = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(buffer);
        const volume = buffer.reduce((a, b) => a + b) / buffer.length;
        
        if (volume > 20) {
          silenceStartRef.current = Date.now();
        } else if (Date.now() - silenceStartRef.current > 3000) {
          console.log("[REC] 3s silence detected. Stopping.");
          if (mediaRecorder.state === 'recording') mediaRecorder.stop();
          return;
        }
        loopRef.current = requestAnimationFrame(checkSilence);
      };
      checkSilence();

      // Max 30s recording
      watchdogRef.current = setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          console.log("[REC] 30s max. Stopping.");
          mediaRecorder.stop();
        }
      }, 30000);

    } catch (err) {
      console.error("[REC] ❌ Mic error:", err);
      setError("Please enable microphone access to continue.");
    }
  };

  const processAudio = async (blob) => {
    updateStatus(STAGES.THINKING);
    const formData = new FormData();
    formData.append('file', blob, 'recording.webm');
    formData.append('interview_id', interviewId);

    try {
      const processingWatchdog = setTimeout(() => {
        if (statusRef.current === STAGES.THINKING) {
          setError("Network is slow, Maya is still thinking...");
        }
      }, 8000);

      await new Promise(r => setTimeout(r, 600));
      console.log("[VOICE] Sending audio to backend...");
      const res = await api.post('/interview/voice', formData);
      clearTimeout(processingWatchdog);
      setError(null);
      
      const { transcription, response } = res.data;
      console.log(`[VOICE] You said: "${transcription}"`);
      console.log(`[VOICE] Maya: "${response?.substring(0, 80)}..."`);
      
      setMessages(prev => [
        ...prev, 
        { role: 'human', content: transcription },
        { role: 'ai', content: response }
      ]);
      
      startMayaTurn(response);
    } catch (err) {
      console.error("[VOICE] ❌ API error:", err);
      setError(null);
      updateStatus(STAGES.ASKING);
      startMayaTurn("I had a small connection issue. Can you repeat your last point?");
    }
  };

  const handleEndInterview = () => {
    stopCurrentAudio();
    window.speechSynthesis?.cancel();
    cleanup();
    navigate(`/results/${interviewId}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white relative flex flex-col">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(219,39,119,0.1),transparent_70%)] pointer-events-none" />
      
      {/* Header */}
      <header className="px-10 py-8 flex items-center justify-between z-20 bg-slate-950/50 backdrop-blur-3xl border-b border-white/5">
        <div className="flex items-center gap-6">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-red-500 flex items-center justify-center shadow-2xl shadow-pink-500/30">
             <BrainCircuit size={32} className="text-white" />
          </motion.div>
          <div>
            <h1 className="font-black text-2xl tracking-tighter uppercase">SadhanaX <span className="text-pink-500">Maya</span></h1>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mt-1">{mode || 'Advanced'} Assessment</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
            <button onClick={() => setShowChat(!showChat)} className={`p-4 rounded-3xl transition-all ${showChat ? 'bg-pink-500 text-white shadow-pink-500/20' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}>
                <MessageSquare size={24} />
            </button>
            {status === STAGES.LISTENING && (
                <button 
                  onClick={() => {
                      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                          mediaRecorderRef.current.stop();
                      }
                  }} 
                  className="px-6 py-4 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-2xl shadow-emerald-500/20"
                >
                    Done Speaking
                </button>
            )}
            <button onClick={() => setShowEndConfirm(true)} className="px-8 py-4 bg-white text-slate-950 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-2xl shadow-white/10">
                End Session
            </button>
        </div>
      </header>

      {/* Main Experience */}
      <main className="flex-1 flex flex-col relative py-12">
        <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-4xl mx-auto w-full">
            <Avatar 
                isSpeaking={status === STAGES.ASKING} 
                isListening={status === STAGES.LISTENING} 
                isThinking={status === STAGES.THINKING} 
            />

            {/* Start Interview Button (needed for audio autoplay policy) */}
            <AnimatePresence>
              {ttsReady && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="mt-8"
                >
                  <button
                    onClick={handleStartInterview}
                    className="flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-105 transition-all shadow-2xl shadow-pink-500/40 animate-pulse"
                  >
                    <Volume2 size={24} />
                    Start Interview
                  </button>
                  <p className="text-slate-500 text-xs text-center mt-3 font-medium">Click to begin — Maya will speak first</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Status Display */}
            <div className="mt-16 w-full max-w-2xl text-center relative">
               {/* LIVE Indicator */}
               <AnimatePresence>
                   {(status === STAGES.LISTENING || status === STAGES.ASKING) && (
                       <motion.div 
                           initial={{ opacity: 0, scale: 0.8 }}
                           animate={{ opacity: 1, scale: 1 }}
                           exit={{ opacity: 0, scale: 0.8 }}
                           className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20"
                       >
                           <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                           <span className="text-[10px] font-black text-rose-400 uppercase tracking-widest">
                             {status === STAGES.ASKING ? '🔊 Maya Speaking' : '🎙️ Mic Live'}
                           </span>
                       </motion.div>
                   )}
               </AnimatePresence>

               <AnimatePresence mode="wait">
                  {status === STAGES.ASKING && messages.length > 0 ? (
                    <motion.div 
                        key={messages[messages.length-1].content}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="space-y-4"
                    >
                        <p className="text-3xl font-black text-white leading-tight tracking-tight">
                        {messages[messages.length-1].content}
                        </p>
                    </motion.div>
                  ) : status === STAGES.LISTENING ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
                        <div className="flex gap-2">
                            {[0,1,2,3,4].map(i => (
                                <motion.div key={i} animate={{ height: [12, 32, 12] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }} className="w-1.5 bg-emerald-400 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                            ))}
                        </div>
                        <p className="text-emerald-400 font-black text-sm uppercase tracking-[0.3em]">Listening for your response</p>
                    </motion.div>
                  ) : status === STAGES.THINKING ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-2">
                        <p className="text-blue-400 font-black text-sm uppercase tracking-[0.3em] animate-pulse">Analyzing technical depth...</p>
                    </motion.div>
                  ) : null}
               </AnimatePresence>
            </div>
        </div>

        {/* Sidebar Transcript */}
        <AnimatePresence>
            {showChat && (
                <motion.div initial={{ x: 500 }} animate={{ x: 0 }} exit={{ x: 500 }}
                    className="absolute right-0 top-0 bottom-0 w-[450px] bg-slate-950/90 backdrop-blur-3xl border-l border-white/5 flex flex-col z-40 shadow-[-50px_0_100px_rgba(0,0,0,0.5)]">
                    <div className="p-10 border-b border-white/5 flex items-center justify-between">
                        <span className="font-black tracking-[0.3em] text-[10px] text-slate-500 uppercase">Live Intelligence Trace</span>
                        <button onClick={() => setShowChat(false)} className="text-slate-500 hover:text-white transition-colors text-2xl font-thin">×</button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-10 space-y-10">
                        {messages.map((msg, i) => (
                            <div key={i} className={`flex flex-col ${msg.role === 'human' ? 'items-end' : 'items-start'}`}>
                                <p className={`max-w-[90%] text-sm font-medium leading-relaxed ${msg.role === 'human' ? 'text-pink-400 text-right' : 'text-slate-200'}`}>
                                    {msg.content}
                                </p>
                                <span className="text-[9px] mt-3 font-black uppercase tracking-widest opacity-30">
                                    {msg.role === 'human' ? 'Candidate Input' : 'Maya - Senior Recruiter'}
                                </span>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
      </main>

      {/* Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-slate-950/95 backdrop-blur-2xl">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="glass-dark border border-white/10 rounded-[3.5rem] p-12 max-w-lg w-full text-center shadow-[0_0_100px_rgba(0,0,0,0.5)]">
            <h3 className="text-4xl font-black mb-4 tracking-tighter">Terminate Assessment?</h3>
            <p className="text-slate-500 font-medium mb-12 text-lg leading-relaxed">Maya will finalize your technical mastery scores and generate the Career Pathfinder report.</p>
            <div className="flex gap-6">
              <button onClick={() => setShowEndConfirm(false)} className="flex-1 py-5 bg-white/5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:bg-white/10">Cancel</button>
              <button onClick={handleEndInterview} className="flex-1 py-5 bg-pink-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-pink-500 shadow-2xl shadow-pink-600/30">Complete Interview</button>
            </div>
          </motion.div>
        </div>
      )}

      {error && (
          <div className="fixed top-8 left-1/2 -translate-x-1/2 px-8 py-4 bg-rose-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest z-[70] shadow-2xl animate-bounce">
              {error}
          </div>
      )}
    </div>
  );
};

export default InterviewPage;
