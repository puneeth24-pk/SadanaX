import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mic, FileText, Cpu, BarChart3, ArrowRight, CheckCircle2, BrainCircuit, Shield, Zap, Download } from 'lucide-react';

const FeatureCard = ({ icon: Icon, title, description }) => (
  <motion.div
    whileHover={{ y: -8 }}
    className="card group hover:border-primary/30 transition-all duration-300"
  >
    <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center text-primary mb-4 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
      <Icon size={24} />
    </div>
    <h3 className="text-xl font-bold mb-2 text-gray-800">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </motion.div>
);

const StepCard = ({ number, title, description }) => (
  <div className="flex gap-4 items-start">
    <div className="w-10 h-10 rounded-full bg-primary text-white font-black flex items-center justify-center flex-shrink-0 text-lg shadow-md">
      {number}
    </div>
    <div>
      <h4 className="font-bold text-gray-800 mb-1">{title}</h4>
      <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
    </div>
  </div>
);

const LandingPage = () => {
  const [deferredPrompt, setDeferredPrompt] = React.useState(null);
  const [showInstallBtn, setShowInstallBtn] = React.useState(false);

  React.useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBtn(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="pt-16">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden px-6">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-pink-100 rounded-full blur-[120px] -z-10 opacity-60 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[100px] -z-10 opacity-40"></div>

        <div className="max-w-7xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <span className="inline-block px-4 py-1.5 mb-6 text-sm font-bold tracking-wider uppercase text-primary bg-pink-50 rounded-full border border-pink-100">
              Next-Gen AI Interview Coach
            </span>
            <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight text-gray-900 leading-[1.1]">
              Master Your Next <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-dark">
                Interview with SadhanaX
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Personalized AI-powered mock interviews that adapt to your resume and experience level. Get real-time feedback and boost your confidence.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link to="/register" className="btn-primary group flex items-center gap-2 text-lg px-8 py-4">
                Get Started Free
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/login" className="btn-secondary text-lg px-8 py-4">
                Sign In
              </Link>
              {showInstallBtn && (
                <button 
                  onClick={handleInstallClick}
                  className="flex items-center gap-2 bg-slate-900 text-white font-bold px-8 py-4 rounded-xl hover:bg-slate-800 transition-all shadow-xl group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  <Download size={20} className="text-pink-500 animate-bounce" />
                  Install App
                </button>
              )}
            </div>

            <div className="mt-16 flex flex-wrap items-center justify-center gap-8 text-gray-500 font-medium">
              {[
                { icon: CheckCircle2, label: 'Resume-Based RAG' },
                { icon: CheckCircle2, label: 'Voice Interaction' },
                { icon: CheckCircle2, label: 'Real-time Scoring' },
                { icon: CheckCircle2, label: 'AI Observability' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon size={18} className="text-green-500" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-surface/30 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 tracking-tight text-gray-900">Core Features</h2>
            <div className="w-20 h-1.5 bg-primary mx-auto rounded-full"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard icon={FileText} title="Resume-Based RAG" description="Upload your resume and get interviewed on exactly what you claim to know. Smart context retrieval via FAISS." />
            <FeatureCard icon={Mic} title="Voice Mock Interviews" description="Natural conversation with browser speech-to-text and text-to-speech technology built in." />
            <FeatureCard icon={Cpu} title="LLaMA 3.1 Intelligence" description="Powered by Groq's high-speed inference engine for low-latency, high-accuracy mock interviews." />
            <FeatureCard icon={BarChart3} title="Observability Feed" description="See exactly why questions were asked. Transparent AI reasoning, RAG chunks, and full Q&A logs." />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 tracking-tight text-gray-900">How It Works</h2>
            <div className="w-20 h-1.5 bg-primary mx-auto rounded-full"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-8">
              <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FileText className="text-primary" size={24} /> Resume Mode
              </h3>
              <StepCard number="1" title="Upload Your Resume" description="Upload PDF or DOCX. We extract text, chunk it, and create embeddings using sentence-transformers." />
              <StepCard number="2" title="RAG-Powered Questions" description="FAISS retrieves relevant resume chunks. The AI asks deep questions about your actual projects and skills." />
              <StepCard number="3" title="Get Evaluated" description="Each answer is scored on technical knowledge and communication. Get detailed feedback and job recommendations." />
            </div>
            <div className="space-y-8">
              <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <Zap className="text-primary" size={24} /> Practice Mode
              </h3>
              <StepCard number="1" title="Choose Your Topic" description="Select from Python, Java, DSA, or AI/ML. Pick your difficulty: Easy, Medium, or Hard." />
              <StepCard number="2" title="Dynamic Questions" description="LLaMA 3.1 generates structured, topic-specific questions adapted to your difficulty level." />
              <StepCard number="3" title="Track Progress" description="View your interview history, scores, and improvement trends across all sessions." />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 bg-gradient-to-br from-primary to-primary-dark">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <Shield size={48} className="text-white/80 mx-auto mb-6" />
            <h2 className="text-4xl font-black text-white mb-4">Ready to Ace Your Interview?</h2>
            <p className="text-white/80 text-lg mb-8">Join thousands of candidates who practice smarter with SadhanaX.</p>
            <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary font-bold px-10 py-4 rounded-xl hover:scale-105 transition-transform shadow-xl text-lg">
              Start Practicing Free <ArrowRight size={20} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-pink-100 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">
              <BrainCircuit size={18} />
            </div>
            <span className="font-bold text-xl text-gray-800">Sadhana<span className="text-primary">X</span></span>
          </div>
          <p className="text-gray-500 text-sm">© 2025 SadhanaX. AI-Powered Interview Preparation Platform.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
