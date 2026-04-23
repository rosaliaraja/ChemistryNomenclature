import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Beaker, Search, RotateCcw, CheckCircle2, XCircle, Info, ArrowRight, Award, Zap, Layers } from 'lucide-react';
import { Question, ExamState, Nomenclature } from '../types';
import { generateQuestionsBatch, validateAnswer } from '../services/geminiService';

export default function ChemistryApp() {
  const [examState, setExamState] = useState<ExamState>({
    questions: [],
    currentIndex: 0,
    userAnswers: [],
    isFinished: false,
    score: 0
  });

  const [loading, setLoading] = useState(false);
  const [currentInputValue, setCurrentInputValue] = useState('');
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [config, setConfig] = useState({
    numQuestions: 50,
    started: false
  });

  const startExam = async () => {
    setLoading(true);
    let allQuestions: Question[] = [];
    
    // Fetch in batches of 10 to reach 50 (or whatever numQuestions is)
    const batchSize = 10;
    const iterations = Math.ceil(config.numQuestions / batchSize);

    for (let i = 0; i < iterations; i++) {
      const remaining = config.numQuestions - allQuestions.length;
      const currentBatchSize = Math.min(batchSize, remaining);
      try {
        const batch = await generateQuestionsBatch(currentBatchSize);
        allQuestions = [...allQuestions, ...batch];
      } catch (error) {
        console.error("Error generating batch", error);
      }
      // If we got enough, break
      if (allQuestions.length >= config.numQuestions) break;
    }

    // Ensure strict alternation if Gemini didn't do it perfectly
    const processedQuestions = allQuestions.slice(0, config.numQuestions).map((q, idx) => ({
      ...q,
      type: (idx % 2 === 0 ? 'formula_to_name' : 'name_to_formula') as any
    }));

    setExamState({
      questions: processedQuestions,
      currentIndex: 0,
      userAnswers: [],
      isFinished: false,
      score: 0
    });
    setLoading(false);
    setConfig(prev => ({ ...prev, started: true }));
    setFeedback(null);
  };

  const currentQuestion = examState.questions[examState.currentIndex];

  const handleSubmit = async () => {
    if (!currentQuestion || loading || feedback) return;

    setLoading(true);
    const result = await validateAnswer(
      currentInputValue,
      currentQuestion.type === 'name_to_formula' ? currentQuestion.formula : currentQuestion.name,
      currentQuestion
    );

    setFeedback({
      isCorrect: result.isCorrect,
      message: result.feedback
    });

    if (result.isCorrect) {
      setExamState(prev => ({ ...prev, score: prev.score + 1 }));
    }

    setExamState(prev => ({
      ...prev,
      userAnswers: [...prev.userAnswers, currentInputValue]
    }));

    setLoading(false);
  };

  const nextQuestion = () => {
    if (examState.currentIndex < examState.questions.length - 1) {
      setExamState(prev => ({ ...prev, currentIndex: prev.currentIndex + 1 }));
      setCurrentInputValue('');
      setFeedback(null);
    } else {
      setExamState(prev => ({ ...prev, isFinished: true }));
    }
  };

  // Header Component from Design
  const AppHeader = () => (
    <header className="h-16 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center border border-cyan-500/30">
          <Beaker className="w-6 h-6 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">QuimiMaster <span className="text-cyan-400 text-sm font-medium ml-1">v3.0</span></h1>
          <p className="text-xs text-slate-400">Formulación Inorgánica • Bachillerato</p>
        </div>
      </div>
      {config.started && !examState.isFinished && (
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-500 uppercase tracking-widest">Compuesto actual</span>
            <span className="text-sm font-bold text-slate-200">{currentQuestion?.compoundType || 'Binario'}</span>
          </div>
          <div className="h-10 w-[1px] bg-slate-800"></div>
          <div className="flex items-center gap-3">
             <div className="text-right">
                <div className="text-xs text-slate-400">Puntos</div>
                <div className="text-sm font-mono font-bold text-orange-400">⚡ {examState.score * 10}</div>
             </div>
          </div>
        </div>
      )}
    </header>
  );

  if (!config.started) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-6 bg-slate-950 relative overflow-hidden">
           {/* Decorative elements */}
           <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-500/10 rounded-full blur-[100px]" />
           <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px]" />

           <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-10 shadow-2xl relative z-10"
           >
             <div className="flex justify-center mb-8">
                <div className="w-16 h-16 bg-cyan-500/20 rounded-2xl flex items-center justify-center border border-cyan-500/30">
                  <Layers size={32} className="text-cyan-400" />
                </div>
             </div>

             <h2 className="text-3xl font-bold text-white text-center mb-2 tracking-tight">Preparar Sesión de Práctica</h2>
             <p className="text-slate-400 text-center mb-10 text-sm">Configura los parámetros para comenzar el laboratorio.</p>
             
             <div className="space-y-6 mb-10">
                <div className="p-5 bg-slate-950/50 border border-slate-800 rounded-2xl">
                   <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Cantidad de Compuestos</label>
                   <div className="flex items-center gap-4">
                      <input 
                        type="range"
                        min="3"
                        max="20"
                        step="1"
                        value={config.numQuestions}
                        onChange={(e) => setConfig(prev => ({ ...prev, numQuestions: parseInt(e.target.value) }))}
                        className="flex-1 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                      />
                      <span className="w-12 text-center font-mono font-bold text-cyan-400 text-xl">{config.numQuestions}</span>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl flex items-center gap-3">
                      <div className="p-2 bg-slate-900 rounded-lg"><Zap size={16} className="text-orange-400" /></div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Modo</p>
                        <p className="text-sm font-medium text-slate-200">Examen</p>
                      </div>
                   </div>
                   <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl flex items-center gap-3">
                      <div className="p-2 bg-slate-900 rounded-lg"><Search size={16} className="text-cyan-400" /></div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Scope</p>
                        <p className="text-sm font-medium text-slate-200">Binarios</p>
                      </div>
                   </div>
                </div>
             </div>

             <button 
               onClick={startExam}
               disabled={loading}
               className="w-full py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-cyan-900/20 disabled:opacity-50 flex items-center justify-center gap-3"
             >
               {loading ? (
                 <>
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                   <span className="uppercase tracking-widest text-sm">Generando Lote de Preguntas...</span>
                 </>
               ) : (
                 <span className="uppercase tracking-widest text-sm">Comenzar Práctica</span>
               )}
             </button>
           </motion.div>
        </main>
      </div>
    );
  }

  if (examState.isFinished) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        <AppHeader />
        <main className="flex-1 p-6 md:p-10 flex items-center justify-center">
           <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 md:p-12 overflow-hidden flex flex-col items-center"
          >
            <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center border border-cyan-500/30 mb-8">
              <Award size={32} className="text-cyan-400" />
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-2">Informe de Laboratorio</h2>
            <div className="flex items-baseline gap-2 mb-10">
              <span className="text-6xl font-black text-white">{examState.score}</span>
              <span className="text-2xl text-slate-500 font-bold">/ {examState.questions.length}</span>
            </div>
            
            <div className="w-full grid md:grid-cols-2 gap-4 mb-10 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
               {examState.questions.map((q, i) => (
                 <div key={q.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">P{i + 1}</span>
                      {examState.userAnswers[i].toLowerCase() === (q.type === 'name_to_formula' ? q.formula : q.name).toLowerCase() ? (
                        <CheckCircle2 size={16} className="text-emerald-500" />
                      ) : (
                        <XCircle size={16} className="text-red-500" />
                      )}
                    </div>
                    <div className="text-sm font-bold text-white mb-1">
                      {q.type === 'name_to_formula' ? q.name : q.formula}
                    </div>
                    <div className="text-xs text-slate-400 flex flex-col gap-1">
                      <span>Tuya: <span className="font-mono text-slate-300">{examState.userAnswers[i]}</span></span>
                      <span>Real: <span className="font-mono text-cyan-400">{q.type === 'name_to_formula' ? q.formula : q.name}</span></span>
                    </div>
                 </div>
               ))}
            </div>

            <button 
              onClick={() => setConfig(prev => ({ ...prev, started: false }))}
              className="px-10 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all border border-slate-700 flex items-center gap-3 uppercase tracking-widest text-xs"
            >
              <RotateCcw size={16} />
              Reiniciar Práctica
            </button>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <AppHeader />
      
      <main className="flex-1 flex p-6 gap-6">
        {/* Sidebar Mini State */}
        <aside className="w-64 space-y-4 hidden md:block">
           <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
              <p className="text-[10px] text-slate-500 mb-2 uppercase tracking-widest font-bold">Progreso del Examen</p>
              <p className="text-2xl font-black text-white mb-4">
                {examState.currentIndex + 1} <span className="text-sm text-slate-500 font-normal">de {examState.questions.length}</span>
              </p>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-cyan-500 transition-all duration-500" 
                  style={{ width: `${((examState.currentIndex + 1) / examState.questions.length) * 100}%` }}
                />
              </div>
           </div>

           <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
              <p className="text-[10px] text-slate-500 mb-4 uppercase tracking-widest font-bold">Resumen de Parámetros</p>
              <nav className="space-y-3">
                 <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Nomenclatura</span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-cyan-400 font-mono uppercase">{currentQuestion?.nomenclature}</span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Compuesto</span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-mono uppercase truncate max-w-[80px]">{currentQuestion?.compoundType}</span>
                 </div>
              </nav>
           </div>
        </aside>

        {/* Main Work Area */}
        <div className="flex-1 flex flex-col gap-6">
           <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl relative overflow-hidden flex flex-col items-center justify-center p-8">
              {/* Progress bar line at top */}
              <div className="absolute top-0 left-0 w-full h-1 flex">
                 {examState.questions.map((_, idx) => (
                    <div 
                      key={idx} 
                      className={`flex-1 h-full border-r border-slate-900/50 ${idx < examState.currentIndex ? 'bg-cyan-500' : idx === examState.currentIndex ? 'bg-cyan-500/50' : 'bg-slate-800'}`}
                    />
                 ))}
              </div>

              <AnimatePresence mode="wait">
                 <motion.div 
                   key={currentQuestion?.id}
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, y: -10 }}
                   className="w-full max-w-2xl text-center"
                 >
                    <span className="text-xs text-cyan-500 font-bold uppercase tracking-[0.2em] mb-4 block">
                      {currentQuestion?.type === 'name_to_formula' ? 'Deduce la Fórmula' : 'Nombra el Compuesto'}
                    </span>
                    
                    <h2 className="text-5xl md:text-7xl font-bold text-white tracking-tight mb-12 select-none leading-tight">
                       {currentQuestion?.type === 'name_to_formula' ? (
                         currentQuestion?.name
                       ) : (
                         <span dangerouslySetInnerHTML={{ __html: currentQuestion?.formula.replace(/(\d+)/g, '<sub class="text-2xl md:text-4xl text-slate-500">$1</sub>') }} />
                       )}
                    </h2>

                    <div className="w-full max-w-lg mx-auto space-y-4">
                       <div className="relative group">
                          <input 
                            type="text"
                            value={currentInputValue}
                            onChange={(e) => setCurrentInputValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !feedback && handleSubmit()}
                            placeholder={currentQuestion?.type === 'name_to_formula' ? "Ej: Fe2O3" : "Ej: Óxido de hierro(III)"}
                            disabled={loading || feedback !== null}
                            autoFocus
                            className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl px-8 py-5 text-xl text-white focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-700 font-mono"
                          />
                          {!feedback && (
                             <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                                <kbd className="px-2 py-1 bg-slate-900 rounded text-[10px] text-slate-500 font-mono border border-slate-800">ENTER</kbd>
                             </div>
                          )}
                       </div>

                       <AnimatePresence>
                         {feedback ? (
                           <motion.div 
                             initial={{ opacity: 0, scale: 0.95 }}
                             animate={{ opacity: 1, scale: 1 }}
                             className={`p-6 rounded-2xl border ${feedback.isCorrect ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-100' : 'bg-red-500/10 border-red-500/20 text-red-100'}`}
                           >
                             <div className="flex items-start gap-4 text-left">
                                {feedback.isCorrect ? (
                                  <div className="p-2 bg-emerald-500/20 rounded-lg"><CheckCircle2 className="text-emerald-400" size={20} /></div>
                                ) : (
                                  <div className="p-2 bg-red-500/20 rounded-lg"><XCircle className="text-red-400" size={20} /></div>
                                )}
                                <div className="flex-1">
                                   <p className="text-sm leading-relaxed mb-4">{feedback.message}</p>
                                   <button 
                                      onClick={nextQuestion}
                                      className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-all font-bold text-white text-xs uppercase tracking-widest"
                                   >
                                      Siguiente Compuesto
                                   </button>
                                </div>
                             </div>
                           </motion.div>
                         ) : (
                           <button 
                             onClick={handleSubmit}
                             disabled={loading || !currentInputValue}
                             className="w-full py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-cyan-900/20 disabled:opacity-50"
                           >
                             {loading ? 'ANALIZANDO...' : 'VERIFICAR RESPUESTA'}
                           </button>
                         )}
                       </AnimatePresence>
                    </div>

                    <div className="mt-12 flex justify-center gap-12 opacity-50 text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">
                       <div className="flex items-center gap-2">
                          <Layers size={14} /> {currentQuestion?.compoundType}
                       </div>
                       <div className="flex items-center gap-2">
                          <Zap size={14} /> Niv. Bachillerato
                       </div>
                    </div>
                 </motion.div>
              </AnimatePresence>
           </div>
        </div>
      </main>

      <footer className="h-10 bg-slate-950 border-t border-slate-900 px-8 flex items-center justify-between text-[10px] text-slate-600 font-mono uppercase tracking-widest">
         <div className="flex gap-6">
            <span>SISTEMA: {currentQuestion?.nomenclature}</span>
            <span>MODO: {currentQuestion?.type === 'formula_to_name' ? 'Nombramiento' : 'Formulación'}</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span>IA LABORATORIO ONLINE</span>
         </div>
      </footer>
    </div>
  );
}
