import React, { useState, useEffect } from 'react';
import { motion, useAnimation } from 'framer-motion';

const TalkingAvatar = ({ isSpeaking = false, isProcessing = false }) => {
  const [eyeState, setEyeState] = useState('open');
  const [mouthShape, setMouthShape] = useState('closed');
  const controls = useAnimation();

  // Mouth shapes (SVG paths)
  const mouthPaths = {
    closed: "M 10 5 Q 25 5 40 5",
    slight: "M 10 5 Q 25 15 40 5",
    open: "M 10 5 Q 25 25 40 5",
    wide: "M 5 5 Q 25 35 45 5",
    u: "M 15 5 Q 25 20 35 5"
  };

  // Blinking logic
  useEffect(() => {
    let blinkTimeout;
    const blink = async () => {
      setEyeState('closed');
      await new Promise(resolve => setTimeout(resolve, 150));
      setEyeState('open');
      const nextBlink = Math.random() * 4000 + 1000;
      blinkTimeout = setTimeout(blink, nextBlink);
    };
    blinkTimeout = setTimeout(blink, 3000);
    return () => clearTimeout(blinkTimeout);
  }, []);

  // Speaking / Lip-sync logic
  useEffect(() => {
    let speakInterval;
    if (isSpeaking) {
      const shapes = ['slight', 'open', 'wide', 'u', 'open'];
      let i = 0;
      speakInterval = setInterval(() => {
        setMouthShape(shapes[i % shapes.length]);
        i++;
      }, 120);
    } else {
      setMouthShape('closed');
      clearInterval(speakInterval);
    }
    return () => clearInterval(speakInterval);
  }, [isSpeaking]);

  return (
    <div className="relative w-full max-w-[500px] aspect-square mx-auto group">
      {/* Dynamic Glow Background */}
      <motion.div
        animate={{
          scale: isProcessing ? [1, 1.15, 1] : isSpeaking ? [1, 1.08, 1] : 1,
          opacity: (isProcessing || isSpeaking) ? [0.6, 0.95, 0.6] : 0.4
        }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-0 bg-gradient-to-tr from-primary/30 to-pink-200/30 rounded-full blur-[80px] -z-10"
      />

      {/* Main Avatar Card */}
      <div className="relative w-full h-full rounded-[60px] overflow-hidden border-[8px] border-white shadow-[0_20px_50px_rgba(255,0,130,0.15)] bg-white ring-2 ring-pink-100/50">
        <img
          src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=1000&auto=format&fit=crop"
          alt="Maya - AI Recruiter"
          className="w-full h-full object-cover grayscale-[10%] hover:grayscale-0 transition-all duration-700"
        />

        {/* CSS-based Eye Overlays for Blinking */}
        <div className="absolute top-[31%] left-[33%] w-[12%] h-[6%] flex items-center justify-center pointer-events-none">
            {eyeState === 'closed' && (
               <div className="w-[80%] h-[5px] bg-[#2a1d15] rounded-full shadow-sm" />
            )}
        </div>
        <div className="absolute top-[31%] left-[53%] w-[12%] h-[6%] flex items-center justify-center pointer-events-none">
            {eyeState === 'closed' && (
               <div className="w-[80%] h-[5px] bg-[#2a1d15] rounded-full shadow-sm" />
            )}
        </div>

        {/* Speaking Overlay (Mouth) */}
        <div className="absolute top-[48%] left-[41.5%] w-[18%] h-[12%] flex items-center justify-center pointer-events-none">
          <svg width="100%" height="100%" viewBox="0 0 60 40" className="drop-shadow-sm overflow-visible">
            <motion.path
                d={mouthPaths[mouthShape]}
                stroke="#4a332a"
                strokeWidth="4.5"
                fill="transparent"
                strokeLinecap="round"
                animate={{ d: mouthPaths[mouthShape] }}
                transition={{ duration: 0.1 }}
            />
          </svg>
        </div>
      </div>


      {/* Status Indicators */}
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 bg-white rounded-full shadow-lg border border-pink-100 whitespace-nowrap">
        <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-amber-400 animate-pulse' : isSpeaking ? 'bg-green-400 animate-bounce' : 'bg-primary'}`} />
        <span className="text-[10px] font-black uppercase tracking-widest text-gray-700">
          {isProcessing ? 'Maya is Thinking' : isSpeaking ? 'Maya is Speaking' : 'Maya is Ready'}
        </span>
      </div>
    </div>
  );
};

export default TalkingAvatar;
