
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import { db } from '../services/db';
import { GoogleGenAI } from "@google/genai";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell 
} from 'recharts';
import { 
  Trophy, 
  Zap, 
  Target, 
  History, 
  TrendingUp, 
  Award, 
  Clock, 
  CheckCircle2, 
  PlayCircle,
  Download,
  School,
  Star,
  Flame,
  Medal,
  Crown,
  Sparkles,
  BrainCircuit,
  Lightbulb,
  ArrowRight,
  ShieldAlert,
  Swords
} from 'lucide-react';

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTip, setAiTip] = useState<string | null>(null);

  const tests = useMemo(() => db.getStudentTests(user!.id), [user]);
  const allUsers = useMemo(() => db.getUsers().filter(u => u.role === 'STUDENT'), []);
  const allTests = useMemo(() => db.getTests(), []);

  // Lógica de Ranking
  const rankingPosition = useMemo(() => {
    const scores = allUsers.map(u => {
      const uTests = allTests.filter(t => t.userId === u.id);
      const acc = uTests.length > 0 ? (uTests.reduce((acc, t) => acc + (t.score / t.totalQuestions), 0) / uTests.length) * 100 : 0;
      const time = uTests.length > 0 ? uTests.reduce((acc, t) => acc + (t.timeSpent / t.totalQuestions), 0) / uTests.length : 0;
      return { id: u.id, score: (acc * 100) - (time * 2), class: u.class };
    }).sort((a, b) => b.score - a.score);

    const schoolRank = scores.findIndex(s => s.id === user?.id) + 1;
    const classScores = scores.filter(s => s.class === user?.class);
    const classRank = classScores.findIndex(s => s.id === user?.id) + 1;

    return { schoolRank, classRank, totalSchool: scores.length, totalClass: classScores.length };
  }, [allUsers, allTests, user]);

  const statsByTable = useMemo(() => {
    const tableData: Record<number, { correct: number; total: number; totalTime: number }> = {};
    for (let i = 2; i <= 10; i++) tableData[i] = { correct: 0, total: 0, totalTime: 0 };

    tests.forEach(test => {
      test.questions.forEach(q => {
        if (tableData[q.table]) {
          tableData[q.table].total++;
          if (q.isCorrect) tableData[q.table].correct++;
          if (q.timeTaken) tableData[q.table].totalTime += q.timeTaken;
        }
      });
    });

    return Object.entries(tableData).map(([table, data]) => ({
      name: `T.${table}`,
      table: parseInt(table),
      accuracy: data.total === 0 ? 0 : Math.round((data.correct / data.total) * 100),
      avgTime: data.total === 0 ? 0 : data.totalTime / data.total
    }));
  }, [tests]);

  const weakestTables = useMemo(() => {
    return statsByTable
      .filter(s => s.accuracy > 0 && s.accuracy < 85)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3);
  }, [statsByTable]);

  const generateAITips = async () => {
    if (tests.length === 0) return;
    setAiLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Aja como o "Grande Mestre da Forja", um Game Master de RPG de matemática. 
      O Herói ${user?.name} está explorando masmorras, mas encontrou resistência nestas salas:
      ${weakestTables.map(w => `- Masmorra da Tabuada do ${w.table}: ${w.accuracy}% de defesa penetrada`).join('\n')}

      Sua missão é dar um pergaminho de sabedoria curto que:
      1. Use uma saudação épica de Game Master.
      2. Identifique o "Boss Final" (a tabuada com menor precisão).
      3. Revele um "Cheat Code" ou truque mnemônico secreto para derrotar esse Boss específico.
      4. Defina uma "Quest Diária" (plano de ação) ultra-curta.

      Estilo: Épico, encorajador, muitos emojis de RPG (⚔️, 🛡️, 🧪, 📜). Máximo 100 palavras.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt
      });
      setAiTip(response.text);
    } catch (e) {
      setAiTip("Os pergaminhos da Forja estão inacessíveis no momento, Herói! Tente novamente após o próximo combate. 🛡️");
    } finally {
      setAiLoading(false);
    }
  };

  const progressData = useMemo(() => {
    return tests.slice(-10).map(test => ({
      date: new Date(test.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      score: Math.round((test.score / test.totalQuestions) * 100)
    }));
  }, [tests]);

  const latestTest = tests[tests.length - 1];
  const avgAccuracy = tests.length > 0 
    ? Math.round(tests.reduce((acc, t) => acc + (t.score / t.totalQuestions), 0) / tests.length * 100) 
    : 0;

  const achievements = useMemo(() => {
    const general = [
      { id: 'start', title: 'Primeiros Passos', desc: 'Realizou o primeiro teste', unlocked: tests.length >= 1, icon: <PlayCircle className="w-5 h-5" />, color: 'bg-indigo-500' },
      { id: 'speed', title: 'Relâmpago', desc: 'Média de acertos acima de 90%', unlocked: avgAccuracy >= 90, icon: <Zap className="w-5 h-5" />, color: 'bg-yellow-500' },
      { id: 'persist', title: 'Foco Total', desc: 'Realizou mais de 10 testes', unlocked: tests.length >= 10, icon: <Flame className="w-5 h-5" />, color: 'bg-orange-500' },
      { id: 'perfect', title: 'Impecável', desc: 'Acertou 100% em um teste', unlocked: tests.some(t => t.score === t.totalQuestions), icon: <Crown className="w-5 h-5" />, color: 'bg-purple-500' },
      { id: 'streak', title: 'Consistência', desc: '3 testes seguidos com > 80%', unlocked: tests.slice(-3).length === 3 && tests.slice(-3).every(t => (t.score / t.totalQuestions) >= 0.8), icon: <Star className="w-5 h-5" />, color: 'bg-emerald-500' },
    ];

    const mastery = statsByTable.map(s => ({
      id: `mastery-${s.table}`,
      title: `Mestre do ${s.table}`,
      desc: `Precisão de 100% na tabuada do ${s.table}`,
      unlocked: s.accuracy === 100,
      icon: <Medal className="w-5 h-5" />,
      color: 'bg-blue-500'
    }));

    return { general, mastery };
  }, [tests, avgAccuracy, statsByTable]);

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-700 no-print">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
              OLÁ, <span className="text-indigo-600 uppercase">{user?.name.split(' ')[0]}</span>! 👋
            </h2>
            <p className="text-slate-500 font-medium text-lg">Seu progresso matemático está decolando.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <button 
              onClick={handleExportPDF}
              className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            >
              <Download className="w-5 h-5 text-indigo-600" />
              RELATÓRIO PDF
            </button>
            <Link 
              to="/test" 
              className="group flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-5 rounded-[2rem] font-black text-lg shadow-2xl shadow-indigo-200 transition-all transform hover:scale-[1.03] active:scale-95"
            >
              <PlayCircle className="w-6 h-6 group-hover:rotate-12 transition-transform" />
              INICIAR NOVO TESTE
            </Link>
          </div>
        </div>

        {/* AI Recommendations Card - Game Master Edition */}
        <div className="grid grid-cols-1 gap-6">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-[3rem] p-8 md:p-12 text-white shadow-2xl shadow-slate-200 group border border-indigo-500/30">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
            <Swords className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5 -rotate-12 group-hover:rotate-0 transition-transform duration-1000" />
            
            <div className="relative z-10 flex flex-col lg:flex-row items-start gap-12">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-6">
                  <div className="bg-indigo-600 p-4 rounded-2xl shadow-lg shadow-indigo-500/50">
                    <BrainCircuit className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black tracking-tighter flex items-center gap-2">
                      Recomendações da Forja IA
                      <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                    </h3>
                    <p className="text-indigo-300 font-bold text-xs uppercase tracking-widest mt-1">Sincronizado com seu Histórico Épico</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <p className="text-slate-300 text-lg font-medium leading-relaxed">
                    Saudações, Herói! Meus algoritmos de mestre detectaram fraquezas nas suas defesas matemáticas. Pronto para a próxima Quest?
                  </p>
                  
                  {weakestTables.length > 0 && !aiTip && (
                    <div className="flex flex-wrap gap-3">
                      {weakestTables.map(w => (
                        <div key={w.table} className="bg-rose-500/20 border border-rose-500/40 px-4 py-2 rounded-xl flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4 text-rose-400" />
                          <span className="text-xs font-black uppercase tracking-tighter">Masmorra do {w.table} ({w.accuracy}%)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {aiTip ? (
                  <div className="mt-8 bg-slate-800/50 backdrop-blur-xl border border-indigo-500/30 p-8 rounded-[2.5rem] animate-in slide-in-from-bottom-4 duration-500 shadow-inner">
                    <div className="flex items-start gap-5">
                      <div className="bg-amber-500/20 p-3 rounded-xl">
                        <Lightbulb className="w-6 h-6 text-amber-400" />
                      </div>
                      <div className="prose prose-invert max-w-none text-slate-200 font-medium italic leading-relaxed whitespace-pre-wrap text-lg">
                        {aiTip}
                      </div>
                    </div>
                    <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-center">
                      <button 
                        onClick={() => setAiTip(null)}
                        className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors"
                      >
                        Descartar Pergaminho
                      </button>
                      <Link to="/test" className="text-xs font-black uppercase text-indigo-400 hover:text-indigo-300 flex items-center gap-2">
                        Ir para a Quest <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="mt-10">
                    <button 
                      disabled={tests.length === 0 || aiLoading}
                      onClick={generateAITips}
                      className="group relative bg-white text-slate-900 px-10 py-5 rounded-2xl font-black text-xl shadow-xl hover:shadow-indigo-500/40 transition-all transform hover:scale-[1.05] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                    >
                      <div className="relative z-10 flex items-center gap-3">
                        {aiLoading ? (
                          <>
                            <div className="w-6 h-6 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
                            CONSULTANDO O MESTRE...
                          </>
                        ) : (
                          <>
                            ABRIR PERGAMINHO DE DICAS
                            <Swords className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                          </>
                        )}
                      </div>
                    </button>
                    {tests.length === 0 && (
                      <p className="mt-4 text-slate-500 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" /> Realize um teste para despertar o Mestre!
                      </p>
                    )}
                  </div>
                )}
              </div>
              
              {/* Stats Visual context */}
              <div className="hidden xl:flex flex-col gap-4">
                 <div className="bg-indigo-500/10 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5 w-72">
                    <div className="flex items-center gap-3 mb-4">
                       <Trophy className="w-5 h-5 text-amber-400" />
                       <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Seu Maior Desafio</p>
                    </div>
                    <p className="text-4xl font-black text-white">
                      {weakestTables[0] ? `Tabuada do ${weakestTables[0].table}` : '---'}
                    </p>
                    <div className="mt-4 w-full bg-white/5 h-2 rounded-full overflow-hidden">
                       <div className="bg-rose-500 h-full" style={{ width: weakestTables[0] ? `${weakestTables[0].accuracy}%` : '0%' }}></div>
                    </div>
                 </div>
                 <div className="bg-white/5 p-6 rounded-3xl border border-white/5 text-center">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Média de Defesa</p>
                    <p className="text-2xl font-black text-indigo-400">{avgAccuracy}%</p>
                 </div>
              </div>
            </div>
          </div>
        </div>

        {/* Status Competitivo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm col-span-1 md:col-span-2 flex flex-col sm:flex-row justify-between items-center gap-8">
              <div className="flex items-center gap-6">
                 <div className="w-20 h-20 bg-amber-100 rounded-[2rem] flex items-center justify-center text-amber-600">
                    <Trophy className="w-10 h-10" />
                 </div>
                 <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Status Competitivo</h3>
                    <p className="text-slate-400 font-bold text-sm">Baseado em Precisão e Velocidade</p>
                 </div>
              </div>
              <div className="flex gap-4">
                 <div className="bg-slate-50 px-6 py-4 rounded-3xl border border-slate-100 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Na Turma</p>
                    <p className="text-2xl font-black text-indigo-600">#{rankingPosition.classRank || '-'}</p>
                 </div>
                 <div className="bg-slate-50 px-6 py-4 rounded-3xl border border-slate-100 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Na Escola</p>
                    <p className="text-2xl font-black text-slate-900">#{rankingPosition.schoolRank || '-'}</p>
                 </div>
              </div>
           </div>
           
           <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100 flex items-center gap-6">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                 <Medal className="w-8 h-8" />
              </div>
              <div>
                 <p className="text-indigo-200 text-[10px] font-black uppercase tracking-widest">Nível de Domínio</p>
                 <p className="text-2xl font-black">
                    {avgAccuracy >= 90 ? 'Grão Mestre' : avgAccuracy >= 70 ? 'Avançado' : 'Iniciante'}
                 </p>
              </div>
           </div>
        </div>

        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
          <h3 className="text-xl font-black text-slate-800 tracking-tighter mb-8 flex items-center gap-3">
            <Award className="w-6 h-6 text-indigo-600" />
            Minha Coleção de Medalhas
          </h3>
          <div className="flex flex-wrap gap-6">
            {achievements.general.map(badge => (
              <div key={badge.id} className="group relative flex flex-col items-center text-center w-32">
                <div className={`p-5 rounded-3xl transition-all duration-500 transform group-hover:-translate-y-2 ${badge.unlocked ? `${badge.color} text-white shadow-xl shadow-indigo-100` : 'bg-slate-100 text-slate-300 opacity-40 grayscale'}`}>
                  {badge.icon}
                </div>
                <div className="mt-3">
                  <h4 className={`font-black text-[11px] uppercase tracking-tighter ${badge.unlocked ? 'text-slate-900' : 'text-slate-300'}`}>{badge.title}</h4>
                </div>
                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] px-3 py-1.5 rounded-lg whitespace-nowrap pointer-events-none z-10">
                  {badge.desc}
                </div>
              </div>
            ))}
            <div className="w-px h-20 bg-slate-100 mx-4 self-center hidden sm:block"></div>
            {achievements.mastery.map(badge => (
              <div key={badge.id} className="group relative flex flex-col items-center text-center w-28">
                <div className={`p-4 rounded-[1.5rem] transition-all duration-500 transform group-hover:rotate-12 ${badge.unlocked ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-300 opacity-40 grayscale'}`}>
                  {badge.icon}
                </div>
                <div className="mt-3">
                  <h4 className={`font-black text-[9px] uppercase tracking-tighter ${badge.unlocked ? 'text-slate-700' : 'text-slate-300'}`}>{badge.title}</h4>
                </div>
                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] px-3 py-1.5 rounded-lg whitespace-nowrap pointer-events-none z-10">
                  {badge.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="bg-indigo-50 p-4 rounded-2xl text-indigo-600">
              <History className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Testes</p>
              <p className="text-3xl font-black text-slate-900">{tests.length}</p>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="bg-emerald-50 p-4 rounded-2xl text-emerald-600">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Precisão</p>
              <p className="text-3xl font-black text-slate-900">{avgAccuracy}%</p>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="bg-amber-50 p-4 rounded-2xl text-amber-600">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Mastery</p>
              <p className="text-3xl font-black text-slate-900">
                {statsByTable.filter(s => s.accuracy >= 90).length}/9
              </p>
            </div>
          </div>

          <div className="bg-indigo-600 p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100 flex items-center gap-5 text-white">
            <div className="bg-white/20 p-4 rounded-2xl">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-black uppercase tracking-widest">Último</p>
              <p className="text-3xl font-black">
                {latestTest ? `${Math.round((latestTest.score / latestTest.totalQuestions) * 100)}%` : '---'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-10">
              <h3 className="text-xl font-black text-slate-800 tracking-tighter flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                Evolução da Performance
              </h3>
              <span className="text-[10px] font-black bg-slate-100 px-3 py-1 rounded-full text-slate-400 uppercase tracking-widest">Últimos 10 testes</span>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#4f46e5" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }} 
                    activeDot={{ r: 8, strokeWidth: 0 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-10">
              <h3 className="text-xl font-black text-slate-800 tracking-tighter flex items-center gap-3">
                <Target className="w-5 h-5 text-indigo-600" />
                Precisão por Tabuada
              </h3>
              <span className="text-[10px] font-black bg-slate-100 px-3 py-1 rounded-full text-slate-400 uppercase tracking-widest">Domínio de 2 a 10</span>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsByTable}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip 
                     cursor={{fill: '#f8fafc'}}
                     contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="accuracy" radius={[10, 10, 10, 10]} barSize={24}>
                    {statsByTable.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.accuracy >= 80 ? '#10b981' : entry.accuracy >= 60 ? '#f59e0b' : '#ef4444'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-slate-800 tracking-tighter flex items-center gap-3">
                <History className="w-5 h-5 text-indigo-600" />
                Histórico de Atividade
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b border-slate-50">
                    <th className="pb-6 text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">Data</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">Modo</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">Performance</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-[10px] tracking-widest px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {tests.slice().reverse().map(test => {
                    const perc = (test.score / test.totalQuestions) * 100;
                    return (
                      <tr key={test.id} className="group hover:bg-slate-50 transition-colors">
                        <td className="py-6 px-4">
                          <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-xl text-slate-400 group-hover:bg-white group-hover:text-indigo-600 transition-colors">
                              <Clock className="w-4 h-4" />
                            </div>
                            <span className="font-bold text-slate-600 text-sm">{new Date(test.date).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </td>
                        <td className="py-6 px-4">
                          <span className="text-slate-500 font-black text-[10px] uppercase tracking-tighter bg-slate-100 px-3 py-1 rounded-full">
                            {test.mode === 'ASSESSMENT' ? 'Avaliação' : 'Treino'}
                          </span>
                        </td>
                        <td className="py-6 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900">{test.score}</span>
                            <span className="text-slate-300 font-bold text-xs">/ {test.totalQuestions}</span>
                          </div>
                        </td>
                        <td className="py-6 px-4 text-right">
                          <div className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                            perc >= 80 ? 'bg-emerald-50 text-emerald-600' : 
                            perc >= 60 ? 'bg-amber-50 text-amber-600' : 
                            'bg-rose-50 text-rose-500'
                          }`}>
                            {perc >= 80 && <CheckCircle2 className="w-3 h-3" />}
                            {perc >= 80 ? 'Excelente' : perc >= 60 ? 'Bom' : 'Abaixo da Média'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {tests.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-24 text-center">
                        <div className="flex flex-col items-center gap-4 text-slate-300">
                          <Target className="w-12 h-12 opacity-20" />
                          <p className="italic font-medium">Você ainda não realizou testes. Vamos começar?</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="print-only print-container bg-white min-h-screen text-slate-900 font-sans p-10">
        <div className="space-y-10 max-w-4xl mx-auto">
          <div className="flex justify-between items-center border-b-4 border-indigo-600 pb-8">
            <div className="flex items-center gap-5">
              <div className="bg-indigo-600 p-5 rounded-3xl text-white">
                <School className="w-10 h-10" />
              </div>
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-indigo-600 uppercase">MathMaster <span className="text-slate-900">Education</span></h1>
                <p className="text-sm font-bold text-slate-400 tracking-widest uppercase">{user?.school || 'MathMaster Academy'}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Data de Emissão</p>
              <p className="font-bold text-xl">{new Date().toLocaleDateString('pt-BR')}</p>
            </div>
          </div>

          <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-200">
             <h2 className="text-2xl font-black mb-6 uppercase tracking-tighter border-b border-slate-200 pb-3">Ficha de Desempenho do Estudante</h2>
             <div className="grid grid-cols-3 gap-8">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nome Completo</p>
                  <p className="text-2xl font-black text-slate-900">{user?.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Turma Atual</p>
                  <p className="text-2xl font-black text-slate-900">{user?.class || 'N/A'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">ID Estudantil</p>
                  <p className="text-2xl font-black text-indigo-600">#{user?.id.slice(-6).toUpperCase()}</p>
                </div>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-10">
             <div className="border border-slate-200 p-8 rounded-[2.5rem]">
                <h3 className="text-sm font-black uppercase text-slate-400 mb-8 text-center tracking-widest">Precisão por Tabuada (%)</h3>
                <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statsByTable}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={5} />
                        <YAxis hide domain={[0, 100]} />
                        <Bar dataKey="accuracy" radius={[5, 5, 5, 5]} barSize={15}>
                          {statsByTable.map((entry, index) => (
                            <Cell key={`cell-print-${index}`} fill="#6366f1" />
                          ))}
                        </Bar>
                      </BarChart>
                   </ResponsiveContainer>
                </div>
             </div>
             <div className="border border-slate-200 p-8 rounded-[2.5rem]">
                <h3 className="text-sm font-black uppercase text-slate-400 mb-8 text-center tracking-widest">Evolução dos Últimos Testes</h3>
                <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={progressData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="date" hide />
                        <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                        <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4, fill: '#4f46e5' }} />
                      </LineChart>
                   </ResponsiveContainer>
                </div>
             </div>
          </div>

          <div className="grid grid-cols-4 gap-6">
              <div className="bg-white border border-slate-200 p-6 rounded-3xl text-center shadow-sm">
                 <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Média de Acertos</p>
                 <p className="text-4xl font-black text-indigo-600">{avgAccuracy}%</p>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-3xl text-center shadow-sm">
                 <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Testes Realizados</p>
                 <p className="text-4xl font-black text-slate-900">{tests.length}</p>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-3xl text-center shadow-sm">
                 <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Tabuadas Masterizadas</p>
                 <p className="text-4xl font-black text-emerald-600">{statsByTable.filter(s => s.accuracy >= 90).length}</p>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-3xl text-center shadow-sm">
                 <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Melhor Score</p>
                 <p className="text-4xl font-black text-amber-500">{tests.length > 0 ? Math.max(...tests.map(t => Math.round((t.score / t.totalQuestions) * 100))) : 0}%</p>
              </div>
          </div>

          <div>
            <h3 className="text-sm font-black uppercase text-slate-400 mb-6 tracking-widest flex items-center gap-2">
              <History className="w-4 h-4" /> Histórico Completo de Avaliações
            </h3>
            <div className="border border-slate-100 rounded-[2rem] overflow-hidden">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-left text-[10px] font-black uppercase text-slate-500">Data do Teste</th>
                    <th className="px-6 py-4 text-center text-[10px] font-black uppercase text-slate-500">Modo</th>
                    <th className="px-6 py-4 text-center text-[10px] font-black uppercase text-slate-500">Acertos</th>
                    <th className="px-6 py-4 text-right text-[10px] font-black uppercase text-slate-500">Aproveitamento (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tests.slice().reverse().map(test => (
                    <tr key={test.id}>
                      <td className="px-6 py-4 text-sm font-bold text-slate-700">{new Date(test.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                      <td className="px-6 py-4 text-sm text-center font-medium text-slate-500">{test.mode === 'ASSESSMENT' ? 'Avaliação' : 'Prática'}</td>
                      <td className="px-6 py-4 text-sm text-center font-black text-slate-900">{test.score} / {test.totalQuestions}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-black text-indigo-600">{Math.round((test.score / test.totalQuestions) * 100)}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-10 border-t border-slate-200 flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <div>Gerado pelo MathMaster Student Portal</div>
            <div>{new Date().getFullYear()} © Educação Matemática por Dados</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default StudentDashboard;
