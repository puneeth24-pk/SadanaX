import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const Avatar = ({ isSpeaking, isListening, isThinking }) => {
  return (
    <div className="relative flex flex-col items-center justify-center p-12">
      {/* Dynamic Background Glows */}
      <AnimatePresence>
        {(isSpeaking || isListening || isThinking) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ 
                opacity: 0.6, 
                scale: isSpeaking ? [1, 1.2, 1] : 1.1,
                rotate: isThinking ? [0, 180, 360] : 0
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className={`absolute w-[28rem] h-[28rem] rounded-full blur-[80px] -z-10 ${
                isSpeaking ? 'bg-pink-500/30' : 
                isListening ? 'bg-emerald-500/20' : 
                'bg-blue-500/20'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Outer Animated Ring */}
      <div className="relative">
          <motion.div
            animate={{
              rotate: 360,
              scale: isSpeaking ? [1, 1.05, 1] : 1,
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className={`absolute -inset-4 rounded-full border border-dashed opacity-30 ${isSpeaking ? 'border-pink-500' : 'border-white/20'}`}
          />

          {/* Main Avatar Container */}
          <div className={`relative w-72 h-72 rounded-full overflow-hidden shadow-[0_0_50px_rgba(236,72,153,0.3)] border-4 transition-all duration-500 z-10 ${
            isSpeaking ? 'border-pink-500 scale-105' : 
            isListening ? 'border-emerald-400' : 
            'border-white/10'
          }`}>
            <img 
                src="/maya.png"
                alt="Maya AI Avatar"
                className="w-full h-full object-cover"
            />
            
            {/* Listening Ripple Overlay */}
            <AnimatePresence>
                {isListening && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0, 0.2, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute inset-0 bg-emerald-400 mix-blend-overlay"
                    />
                )}
            </AnimatePresence>

            {/* Thinking / Processing Overlay */}
            <AnimatePresence>
                {isThinking && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center"
                >
                    <div className="flex gap-3">
                        {[0, 1, 2].map((i) => (
                            <motion.div
                                key={i}
                                className="w-4 h-4 bg-pink-500 rounded-full shadow-[0_0_15px_rgba(236,72,153,0.8)]"
                                animate={{ 
                                    y: [0, -15, 0],
                                    scale: [1, 1.2, 1],
                                    opacity: [0.3, 1, 0.3]
                                }}
                                transition={{ 
                                    duration: 0.8, 
                                    repeat: Infinity, 
                                    delay: i * 0.15,
                                    ease: "easeInOut"
                                }}
                            />
                        ))}
                    </div>
                </motion.div>
                )}
            </AnimatePresence>
          </div>
      </div>

      {/* Persona Status Label */}
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-10 px-8 py-3 rounded-2xl border font-black text-xs uppercase tracking-[0.2em] shadow-2xl backdrop-blur-xl transition-all duration-500 flex items-center gap-3 ${
            isSpeaking ? 'bg-pink-500/10 border-pink-500/30 text-pink-400' :
            isListening ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
            isThinking ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
            'bg-white/5 border-white/10 text-slate-400'
        }`}
      >
        <span className={`w-2 h-2 rounded-full animate-pulse ${
             isSpeaking ? 'bg-pink-400' : isListening ? 'bg-emerald-400' : 'bg-blue-400'
        }`} />
        {isSpeaking ? 'Maya is Speaking' : isListening ? 'Maya is Listening' : isThinking ? 'Maya is Thinking' : 'Session Active'}
      </motion.div>
    </div>
  );
};

export default Avatar;
