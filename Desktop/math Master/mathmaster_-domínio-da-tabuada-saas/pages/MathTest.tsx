
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { db } from '../services/db';
import { Question, TestAttempt } from '../types';
import { CheckCircle2, XCircle, Zap, Timer, Target, Flame } from 'lucide-react';

const MathTest: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [showStreakBonus, setShowStreakBonus] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentQuestionTime, setCurrentQuestionTime] = useState(0);
  
  const questionStartTime = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const playSound = (type: 'success' | 'error' | 'streak') => {
    try {
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      } else if (type === 'streak') {
        osc.type = 'sine';
        const freq = 600 + (streak * 20); 
        osc.frequency.setValueAtTime(freq, ctx.currentTime); 
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      }

      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.warn('Falha no áudio:', e);
    }
  };

  const generateTest = useCallback(() => {
    const newQuestions: Question[] = [];
    for (let t = 2; t <= 10; t++) {
      const multipliers = [1,2,3,4,5,6,7,8,9,10].sort(() => 0.5 - Math.random()).slice(0, 3);
      multipliers.forEach(m => {
        newQuestions.push({ table: t, multiplier: m, answer: t * m });
      });
    }
    setQuestions(newQuestions.sort(() => 0.5 - Math.random()));
    setStarted(true);
    setTime(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCurrentIndex(0);
    setIsFinished(false);
    setFeedback(null);
    setShowStreakBonus(false);
    setIsProcessing(false);
    setCurrentQuestionTime(0);
    questionStartTime.current = Date.now();
  }, []);

  useEffect(() => {
    let interval: any;
    if (started && !isFinished) {
      interval = setInterval(() => {
        setTime(t => t + 1);
        setCurrentQuestionTime(qt => qt + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [started, isFinished]);

  const handleAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswer || isProcessing) return;

    setIsProcessing(true);
    const endTime = Date.now();
    const timeTaken = Math.round((endTime - questionStartTime.current) / 1000);
    
    const current = questions[currentIndex];
    const isCorrect = parseInt(userAnswer) === current.answer;
    
    setFeedback(isCorrect ? 'correct' : 'incorrect');

    if (isCorrect) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > maxStreak) setMaxStreak(newStreak);
      setScore(s => s + 1);

      if (newStreak >= 2) {
        setShowStreakBonus(true);
        playSound('streak');
        setTimeout(() => setShowStreakBonus(false), 800);
      } else {
        playSound('success');
      }
    } else {
      setStreak(0);
      playSound('error');
    }

    const updatedQuestions = [...questions];
    updatedQuestions[currentIndex] = { 
      ...current, 
      userAnswer: parseInt(userAnswer), 
      isCorrect,
      timeTaken
    };
    
    setQuestions(updatedQuestions);

    setTimeout(() => {
      setFeedback(null);
      setUserAnswer('');
      setIsProcessing(false);
      setCurrentQuestionTime(0);

      if (currentIndex + 1 < questions.length) {
        setCurrentIndex(currentIndex + 1);
        questionStartTime.current = Date.now();
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        finishTest(updatedQuestions);
      }
    }, 650);
  };

  const finishTest = (finalQuestions: Question[]) => {
    setIsFinished(true);
    const finalScore = finalQuestions.filter(q => q.isCorrect).length;
    const testRecord: TestAttempt = {
      id: Date.now().toString(),
      userId: user!.id,
      date: new Date().toISOString(),
      score: finalScore,
      totalQuestions: finalQuestions.length,
      timeSpent: time,
      questions: finalQuestions,
      mode: 'ASSESSMENT'
    };
    db.addTest(testRecord);
  };

  if (!started) {
    return (
      <div className="max-w-2xl mx-auto mt-20 p-10 bg-white rounded-[3rem] shadow-2xl border-4 border-indigo-50 text-center animate-in fade-in slide-in-from-bottom-10 duration-700">
        <div className="w-24 h-24 bg-indigo-600 rounded-3xl flex items-center justify-center text-white mx-auto mb-8 shadow-xl shadow-indigo-100 rotate-3">
          <Zap className="w-12 h-12" />
        </div>
        <h2 className="text-4xl font-black text-slate-900 mb-4 uppercase tracking-tighter italic">DESAFIO DE <span className="text-indigo-600">MESTRE!</span></h2>
        <p className="text-slate-500 mb-10 font-medium leading-relaxed">
          Sua precisão e agilidade serão testadas agora. <br/>
          Velocidade conta pontos no ranking global!
        </p>
        <button 
          onClick={generateTest}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 rounded-[2.5rem] font-black text-2xl shadow-2xl shadow-indigo-200 transition-all active:scale-95 transform hover:scale-[1.02]"
        >
          COMEÇAR AGORA 🚀
        </button>
      </div>
    );
  }

  if (isFinished) {
    const perc = Math.round((score / questions.length) * 100);
    return (
      <div className="max-w-2xl mx-auto mt-20 p-10 bg-white rounded-[3rem] shadow-2xl border-4 border-indigo-50 text-center animate-in zoom-in duration-500">
        <div className="text-8xl mb-6">
          {perc >= 90 ? '🏆' : perc >= 70 ? '🥈' : '💪'}
        </div>
        <h2 className="text-4xl font-black text-slate-900 mb-2 uppercase tracking-tighter">Fim do Treino!</h2>
        <p className="text-slate-400 font-bold mb-10 uppercase tracking-widest text-xs">Análise de desempenho finalizada</p>
        
        <div className="grid grid-cols-2 gap-6 mb-10">
          <div className="bg-indigo-50 p-8 rounded-[2.5rem] border border-indigo-100">
            <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest mb-1">Acertos</p>
            <p className="text-5xl font-black text-indigo-900">{score}<span className="text-2xl text-indigo-300">/27</span></p>
          </div>
          <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Tempo Total</p>
            <p className="text-5xl font-black text-slate-900">{Math.floor(time / 60)}:{(time % 60).toString().padStart(2, '0')}</p>
          </div>
        </div>

        <button 
          onClick={() => navigate('/dashboard')}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white py-6 rounded-[2.5rem] font-black text-lg transition-all shadow-xl uppercase tracking-tighter"
        >
          Ver minha Evolução
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto mt-12 px-4 space-y-8">
      <div className="grid grid-cols-3 gap-4 items-end">
        <div className="flex flex-col">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1">
            <Target className="w-3 h-3" /> Progresso
          </span>
          <span className="text-xl font-black text-slate-800">{currentIndex + 1} <span className="text-slate-300">/ {questions.length}</span></span>
        </div>
        
        <div className="flex flex-col items-center">
          {streak > 1 && (
            <div className={`bg-orange-500 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter flex items-center gap-1 transition-all
              ${streak >= 5 ? 'animate-bounce ring-4 ring-orange-200' : ''}
            `}>
              <Flame className={`w-3 h-3 ${streak >= 5 ? 'fill-current' : ''}`} /> {streak} COMBO!
            </div>
          )}
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1">
            <Timer className="w-3 h-3" /> Tempo Questão
          </span>
          <span className={`px-4 py-1.5 rounded-xl font-black tabular-nums text-sm transition-colors duration-500 ${currentQuestionTime > 5 ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-900 text-white'}`}>
            {currentQuestionTime}s
          </span>
        </div>
      </div>

      <div className="bg-slate-200 rounded-full h-4 overflow-hidden shadow-inner">
        <div 
          className="bg-indigo-600 h-full transition-all duration-500 ease-out shadow-[0_0_15px_rgba(79,70,229,0.3)]"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <div className={`bg-white rounded-[4rem] shadow-2xl p-14 border-4 transition-all duration-300 relative overflow-hidden
        ${feedback === 'correct' ? 'feedback-correct animate-pop' : ''}
        ${feedback === 'incorrect' ? 'feedback-incorrect animate-shake' : ''}
        ${streak >= 5 ? 'border-orange-200 ring-8 ring-orange-50' : 'border-white'}
      `}>
        {showStreakBonus && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 -translate-y-12 animate-in slide-in-from-bottom-4 fade-in duration-700 pointer-events-none z-10">
            <div className="bg-orange-500 text-white px-6 py-2 rounded-full font-black text-xl shadow-xl flex items-center gap-2 scale-110">
              <Zap className="w-6 h-6 fill-current" />
              <span>{streak}x COMBO!</span>
            </div>
          </div>
        )}

        <div className={`absolute top-0 left-0 w-4 h-full transition-colors duration-300
          ${feedback === 'correct' ? 'bg-emerald-500' : feedback === 'incorrect' ? 'bg-rose-500' : streak >= 5 ? 'bg-orange-500' : 'bg-indigo-600'}
        `}></div>
        
        <div className="absolute top-10 right-10 transition-all duration-300">
          {feedback === 'correct' && <CheckCircle2 className="w-16 h-16 text-emerald-500 animate-in zoom-in" />}
          {feedback === 'incorrect' && <XCircle className="w-16 h-16 text-rose-500 animate-in zoom-in" />}
        </div>
        
        <div className="text-[10rem] font-black text-slate-900 mb-12 flex items-center justify-center space-x-10 leading-none tracking-tighter">
          <span className="drop-shadow-sm">{questions[currentIndex].table}</span>
          <span className="text-indigo-100 text-6xl">×</span>
          <span className="drop-shadow-sm">{questions[currentIndex].multiplier}</span>
        </div>

        <form onSubmit={handleAnswer} className="relative">
          <div className="absolute left-1/2 -translate-x-1/2 -top-10">
             <span className="text-[10px] font-black uppercase text-indigo-300 tracking-[0.3em]">Sua Resposta</span>
          </div>
          <input
            autoFocus
            ref={inputRef}
            type="number"
            disabled={isProcessing}
            className={`w-full text-center text-8xl font-black py-10 px-4 bg-slate-50 rounded-[3rem] border-4 outline-none tabular-nums transition-all
              ${feedback === 'correct' ? 'border-emerald-200 text-emerald-700 bg-emerald-100 shadow-inner' : 
                feedback === 'incorrect' ? 'border-rose-200 text-rose-700 bg-rose-100 shadow-inner' : 
                'border-slate-100 focus:border-indigo-600 focus:ring-12 focus:ring-indigo-50 text-slate-900'}
            `}
            placeholder="??"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
          />
          <button 
            type="submit"
            disabled={isProcessing}
            className={`w-full mt-10 text-white font-black py-7 rounded-[2.5rem] text-3xl shadow-2xl transition-all uppercase tracking-tighter transform active:scale-95
              ${feedback === 'correct' ? 'bg-emerald-500' : 
                feedback === 'incorrect' ? 'bg-rose-500' : 
                streak >= 5 ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-100' :
                'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'}
            `}
          >
            {isProcessing ? 'PROCESSANDO...' : 'CONFIRMAR'}
          </button>
        </form>
      </div>
      
      <p className="text-center text-slate-400 font-bold text-[10px] uppercase tracking-widest">
        DICA: Responda rápido para subir no ranking de eficiência!
      </p>
    </div>
  );
};

export default MathTest;
