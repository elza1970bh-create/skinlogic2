
import React, { useMemo, useState } from 'react';
import { db } from '../services/db';
import { User, TestAttempt, PerformanceAlert } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, LineChart, Line, Cell
} from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { Users, BookOpen, Settings2, Trash2, Edit3, Plus, Filter, History, Clock, Target, Calendar, Download, School, ExternalLink, TrendingUp, Bell, AlertTriangle, ArrowRight, Trophy, Medal } from 'lucide-react';

const TeacherDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'geral' | 'gestao' | 'ranking' | 'ia' | 'historico'>('geral');
  const [gestaoSubTab, setGestaoSubTab] = useState<'alunos' | 'turmas'>('alunos');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [classFilter, setClassFilter] = useState<string>('all');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  
  // Modals state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<User | null>(null);
  const [editingClass, setEditingClass] = useState<{old: string, new: string} | null>(null);

  // Form states
  const [studentForm, setStudentForm] = useState({ name: '', email: '', class: '', password: '123' });
  const [classForm, setClassForm] = useState('');

  const allTests = useMemo(() => db.getTests(), [activeTab, gestaoSubTab]);
  const allStudents = useMemo(() => db.getUsers().filter(u => u.role === 'STUDENT'), [activeTab, showStudentModal, gestaoSubTab]);
  const classes = useMemo(() => db.getClasses(), [activeTab, showClassModal, gestaoSubTab]);

  // Lógica de Notificações/Alertas
  const performanceAlerts = useMemo(() => {
    const alerts: PerformanceAlert[] = [];
    allStudents.forEach(student => {
      const studentTests = allTests
        .filter(t => t.userId === student.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      if (studentTests.length === 0) return;
      
      const lastTest = studentTests[0];
      const tableStats: Record<number, { correct: number, total: number }> = {};
      
      lastTest.questions.forEach(q => {
        if (!tableStats[q.table]) tableStats[q.table] = { correct: 0, total: 0 };
        tableStats[q.table].total++;
        if (q.isCorrect) tableStats[q.table].correct++;
      });

      Object.entries(tableStats).forEach(([table, stats]) => {
        const accuracy = (stats.correct / stats.total) * 100;
        if (accuracy < 70) {
          alerts.push({
            id: `${student.id}-${table}-${lastTest.id}`,
            studentId: student.id,
            studentName: student.name,
            table: parseInt(table),
            accuracy: Math.round(accuracy),
            date: lastTest.date,
            class: student.class
          });
        }
      });
    });
    return alerts;
  }, [allStudents, allTests]);

  const studentRankings = useMemo(() => {
    return allStudents.map(s => {
      const tests = allTests.filter(t => t.userId === s.id);
      const avgAccuracy = tests.length > 0 ? (tests.reduce((acc, t) => acc + (t.score / t.totalQuestions), 0) / tests.length) * 100 : 0;
      const avgTime = tests.length > 0 ? tests.reduce((acc, t) => acc + (t.timeSpent / t.totalQuestions), 0) / tests.length : 0;
      
      // Score de Eficiência: Prioriza precisão, usa tempo como desempate
      const efficiencyScore = (avgAccuracy * 100) - (avgTime * 2);

      return { 
        ...s, 
        accuracy: Math.round(avgAccuracy), 
        avgTime: parseFloat(avgTime.toFixed(1)),
        efficiencyScore,
        testCount: tests.length 
      };
    }).sort((a, b) => b.efficiencyScore - a.efficiencyScore);
  }, [allStudents, allTests]);

  const classRankings = useMemo(() => {
    return classes.map(className => {
      const studentsInClass = studentRankings.filter(s => s.class === className);
      if (studentsInClass.length === 0) return { name: className, accuracy: 0, avgTime: 0, score: 0 };
      
      const avgAcc = studentsInClass.reduce((acc, s) => acc + s.accuracy, 0) / studentsInClass.length;
      const avgTime = studentsInClass.reduce((acc, s) => acc + s.avgTime, 0) / studentsInClass.length;
      
      return {
        name: className,
        accuracy: Math.round(avgAcc),
        avgTime: parseFloat(avgTime.toFixed(1)),
        score: (avgAcc * 100) - (avgTime * 2)
      };
    }).sort((a, b) => b.score - a.score);
  }, [classes, studentRankings]);

  const selectedStudent = useMemo(() => {
    return allStudents.find(s => s.id === selectedStudentId);
  }, [selectedStudentId, allStudents]);

  const filteredRankings = useMemo(() => {
    if (classFilter === 'all') return studentRankings;
    return studentRankings.filter(s => s.class === classFilter);
  }, [studentRankings, classFilter]);

  const selectedStudentTests = useMemo(() => {
    if (!selectedStudentId) return [];
    return allTests.filter(t => t.userId === selectedStudentId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [selectedStudentId, allTests]);

  const studentIndividualStats = useMemo(() => {
    if (selectedStudentTests.length === 0) return null;
    const avgScore = Math.round(selectedStudentTests.reduce((acc, t) => acc + (t.score / t.totalQuestions), 0) / selectedStudentTests.length * 100);
    const bestScore = Math.max(...selectedStudentTests.map(t => Math.round((t.score / t.totalQuestions) * 100)));
    const totalTime = selectedStudentTests.reduce((acc, t) => acc + t.timeSpent, 0);
    return { avgScore, bestScore, totalTime, count: selectedStudentTests.length };
  }, [selectedStudentTests]);

  const progressData = useMemo(() => {
    return selectedStudentTests.slice().reverse().map(test => ({
      date: new Date(test.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      score: Math.round((test.score / test.totalQuestions) * 100)
    }));
  }, [selectedStudentTests]);

  const filteredTestsCount = useMemo(() => {
    if (classFilter === 'all') return allTests.length;
    const filteredStudentIds = new Set(filteredRankings.map(s => s.id));
    return allTests.filter(t => filteredStudentIds.has(t.userId)).length;
  }, [allTests, filteredRankings, classFilter]);

  const radarData = useMemo(() => {
    if (!selectedStudentId) return [];
    const tests = allTests.filter(t => t.userId === selectedStudentId);
    const tables = Array.from({length: 9}, (_, i) => i + 2); // 2-10
    const stats = tables.map(num => {
      let correct = 0, total = 0;
      tests.forEach(test => {
        const questions = test.questions.filter(q => q.table === num);
        total += questions.length;
        correct += questions.filter(q => q.isCorrect).length;
      });
      return { subject: `T.${num}`, A: total === 0 ? 0 : Math.round((correct / total) * 100) };
    });
    return stats;
  }, [selectedStudentId, allTests]);

  const generateAIInsights = async () => {
    if (!selectedStudentId) return;
    setAiLoading(true);
    const student = allStudents.find(s => s.id === selectedStudentId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analise o desempenho em tabuada do aluno ${student?.name}. 
      Dados de precisão por tabuada (2 a 10): ${JSON.stringify(radarData)}.
      Como tutor pedagógico, crie um relatório curto com:
      1. Diagnóstico de pontos fortes e fracos.
      2. 3 recomendações de exercícios para as tabuadas com menor desempenho.
      3. Uma mensagem de incentivo.
      Responda em Português formatado em Markdown.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt
      });
      setAiReport(response.text);
    } catch (e) {
      setAiReport("Erro ao gerar diagnóstico. Verifique sua chave API.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    if (editingStudent) {
      const updatedUsers = users.map(u => u.id === editingStudent.id ? { ...u, ...studentForm } : u);
      db.saveUsers(updatedUsers);
    } else {
      db.saveUsers([...users, { ...studentForm, id: Date.now().toString(), role: 'STUDENT', school: 'MathMaster Academy' }]);
    }
    setShowStudentModal(false);
    setEditingStudent(null);
    setStudentForm({ name: '', email: '', class: '', password: '123' });
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    const currentClasses = db.getClasses();
    if (editingClass) {
      db.updateClass(editingClass.old, classForm);
    } else {
      if (!currentClasses.includes(classForm)) {
        db.saveClasses([...currentClasses, classForm]);
      }
    }
    setShowClassModal(false);
    setEditingClass(null);
    setClassForm('');
  };

  const openEditStudent = (student: User) => {
    setEditingStudent(student);
    setStudentForm({ name: student.name, email: student.email, class: student.class || '', password: student.password || '123' });
    setShowStudentModal(true);
  };

  const openEditClass = (className: string) => {
    setEditingClass({ old: className, new: className });
    setClassForm(className);
    setShowClassModal(true);
  };

  const handleDeleteClass = (className: string) => {
    if (confirm(`Tem certeza que deseja excluir a turma "${className}"? Os alunos ficarão sem turma.`)) {
      db.deleteClass(className);
    }
  };

  const handleExportPDF = () => {
    window.print();
  };

  const navigateToStudentHistory = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveTab('historico');
    setAiReport(null);
  };

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 no-print">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-10 gap-6">
          <div className="flex items-center gap-6">
            <div>
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Painel <span className="text-indigo-600">Docente</span></h2>
              <p className="text-slate-500 font-medium">Controle Total de Aprendizagem</p>
            </div>
            <div className="relative group cursor-pointer" onClick={() => setActiveTab('geral')}>
              <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm group-hover:bg-slate-50 transition-all">
                <Bell className={`w-6 h-6 ${performanceAlerts.length > 0 ? 'text-indigo-600 animate-swing' : 'text-slate-300'}`} />
                {performanceAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white animate-pulse">
                    {performanceAlerts.length}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full xl:w-auto">
            <div className="relative group min-w-[200px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Filter className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </div>
              <select 
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="block w-full pl-10 pr-10 py-3 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-2xl shadow-sm focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 transition-all outline-none appearance-none cursor-pointer"
              >
                <option value="all">Todas as Turmas</option>
                {classes.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="flex bg-slate-200/50 p-1.5 rounded-2xl overflow-x-auto hide-scrollbar">
              {['geral', 'gestao', 'ranking', 'historico', 'ia'].map(t => (
                <button key={t} onClick={() => setActiveTab(t as any)} className={`px-5 py-2.5 rounded-xl text-sm font-bold capitalize transition-all whitespace-nowrap ${activeTab === t ? 'bg-white shadow-lg text-indigo-600' : 'text-slate-500'}`}>
                  {t === 'ia' ? 'IA Insights' : t === 'historico' ? 'Histórico' : t === 'ranking' ? 'Rankings' : t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeTab === 'geral' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-indigo-600 text-white p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100">
              <h4 className="uppercase text-[10px] font-black tracking-widest opacity-70">Aproveitamento Médio</h4>
              <p className="text-5xl font-black mt-2">
                {filteredRankings.length > 0 ? Math.round(filteredRankings.reduce((acc, s) => acc + s.accuracy, 0) / filteredRankings.length) : 0}%
              </p>
            </div>
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
              <h4 className="uppercase text-[10px] font-black tracking-widest text-slate-400">Total de Alunos</h4>
              <p className="text-5xl font-black text-slate-900 mt-2">{filteredRankings.length}</p>
            </div>
            <div className="bg-emerald-500 text-white p-8 rounded-[2.5rem] shadow-xl shadow-emerald-100">
              <h4 className="uppercase text-[10px] font-black tracking-widest opacity-70">Testes Realizados</h4>
              <p className="text-5xl font-black mt-2">{filteredTestsCount}</p>
            </div>

            <div className="md:col-span-3 lg:col-span-1 bg-white p-8 rounded-[2.5rem] border-2 border-rose-50 shadow-sm animate-in slide-in-from-left-5">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-black text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-500" />
                  Alertas de Atenção
                </h3>
                <span className="bg-rose-50 text-rose-500 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-tighter">Crítico &lt; 70%</span>
              </div>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
                {performanceAlerts.filter(a => classFilter === 'all' || a.class === classFilter).length > 0 ? (
                  performanceAlerts
                    .filter(a => classFilter === 'all' || a.class === classFilter)
                    .map(alert => (
                    <div key={alert.id} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl group hover:border-rose-200 transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-black text-slate-900 text-sm">{alert.studentName}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tabuada do {alert.table}</p>
                        </div>
                        <span className="text-rose-600 font-black text-xs">{alert.accuracy}%</span>
                      </div>
                      <button 
                        onClick={() => navigateToStudentHistory(alert.studentId)}
                        className="w-full mt-3 flex items-center justify-center gap-2 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase text-slate-500 hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-all"
                      >
                        Intervir Agora <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center text-slate-300 italic flex flex-col items-center gap-3">
                    <Target className="w-8 h-8 opacity-20" />
                    <p className="text-sm">Nenhum alerta crítico detectado no momento.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-3 lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 h-96">
              <h3 className="font-black text-slate-800 mb-6 flex items-center gap-2"><BookOpen className="w-5 h-5 text-indigo-600" /> Desempenho por Turma</h3>
              <ResponsiveContainer width="100%" height="80%">
                <BarChart data={classRankings.filter(c => classFilter === 'all' || c.name === classFilter)}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis unit="%" axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: '#f8fafc'}} />
                  <Bar dataKey="accuracy" name="Precisão Média" fill="#6366f1" radius={[12, 12, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'ranking' && (
          <div className="space-y-10 animate-in fade-in duration-500">
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Ranking de Alunos */}
                <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                   <div className="flex items-center justify-between mb-8">
                      <h3 className="text-2xl font-black flex items-center gap-3 tracking-tighter">
                        <Trophy className="w-6 h-6 text-amber-500" />
                        Ranking de Alunos
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Baseado em Precisão + Tempo</span>
                   </div>
                   <div className="space-y-4">
                      {filteredRankings.slice(0, 10).map((student, index) => (
                        <div key={student.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-3xl border border-slate-100 hover:scale-[1.01] transition-transform">
                           <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm ${
                                index === 0 ? 'bg-amber-100 text-amber-600 border border-amber-200' :
                                index === 1 ? 'bg-slate-200 text-slate-600 border border-slate-300' :
                                index === 2 ? 'bg-orange-100 text-orange-600 border border-orange-200' :
                                'bg-white text-slate-400'
                              }`}>
                                {index + 1}
                              </div>
                              <div>
                                 <p className="font-black text-slate-900">{student.name}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{student.class || 'Sem Turma'}</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="font-black text-indigo-600">{student.accuracy}%</p>
                              <p className="text-[10px] font-bold text-slate-400 flex items-center justify-end gap-1">
                                <Clock className="w-2 h-2" /> {student.avgTime}s/questão
                              </p>
                           </div>
                        </div>
                      ))}
                      {filteredRankings.length === 0 && <p className="text-center py-20 text-slate-300 italic">Sem dados de ranking para este filtro.</p>}
                   </div>
                </div>

                {/* Ranking de Turmas */}
                <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                   <div className="flex items-center justify-between mb-8">
                      <h3 className="text-2xl font-black flex items-center gap-3 tracking-tighter">
                        <School className="w-6 h-6 text-indigo-600" />
                        Ranking de Turmas
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Desempenho Coletivo</span>
                   </div>
                   <div className="space-y-4">
                      {classRankings.map((c, index) => (
                        <div key={c.name} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                           <div className="flex items-center gap-5">
                              <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-black">
                                 {index + 1}º
                              </div>
                              <div>
                                 <p className="text-xl font-black text-slate-900">{c.name}</p>
                                 <div className="flex items-center gap-3 mt-1">
                                    <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">{c.accuracy}% Acertos</span>
                                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{c.avgTime}s Médio</span>
                                 </div>
                              </div>
                           </div>
                           <div className="h-12 w-32">
                              <ResponsiveContainer width="100%" height="100%">
                                 <BarChart data={[{v: c.accuracy}]}>
                                    <Bar dataKey="v" fill={index === 0 ? '#fbbf24' : '#6366f1'} radius={[4, 4, 4, 4]} />
                                 </BarChart>
                              </ResponsiveContainer>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'gestao' && (
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
            <div className="flex border-b border-slate-100">
              <button 
                onClick={() => setGestaoSubTab('alunos')} 
                className={`flex-1 py-6 font-black text-sm uppercase tracking-tighter flex items-center justify-center gap-2 transition-all ${gestaoSubTab === 'alunos' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
              >
                <Users className="w-4 h-4" /> Gestão de Alunos
              </button>
              <button 
                onClick={() => setGestaoSubTab('turmas')} 
                className={`flex-1 py-6 font-black text-sm uppercase tracking-tighter flex items-center justify-center gap-2 transition-all ${gestaoSubTab === 'turmas' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
              >
                <Settings2 className="w-4 h-4" /> Gerenciar Turmas
              </button>
            </div>

            <div className="p-8">
              {gestaoSubTab === 'alunos' ? (
                <>
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex flex-col">
                      <h3 className="text-xl font-black text-slate-800">Listagem de Alunos</h3>
                      {classFilter !== 'all' && (
                        <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest mt-1">Filtrado por: {classFilter}</span>
                      )}
                    </div>
                    <button onClick={() => {setEditingStudent(null); setStudentForm({ name: '', email: '', class: classFilter !== 'all' ? classFilter : '', password: '123' }); setShowStudentModal(true)}} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100">
                      <Plus className="w-4 h-4" /> Novo Aluno
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b">
                          <th className="px-8 py-4">Estudante</th>
                          <th className="px-8 py-4">Turma Atual</th>
                          <th className="px-8 py-4">Aproveitamento</th>
                          <th className="px-8 py-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredRankings.map(s => (
                          <tr key={s.id} className="hover:bg-slate-50/80 transition-all group">
                            <td className="px-8 py-6">
                              <button 
                                onClick={() => navigateToStudentHistory(s.id)}
                                className="text-left flex flex-col group/name"
                              >
                                <div className="font-bold text-slate-900 group-hover/name:text-indigo-600 transition-colors flex items-center gap-2">
                                  {s.name}
                                  <ExternalLink className="w-3 h-3 opacity-0 group-hover/name:opacity-100 transition-opacity" />
                                </div>
                                <div className="text-xs text-slate-400 font-medium tracking-tight">{s.email}</div>
                              </button>
                            </td>
                            <td className="px-8 py-6">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${s.class ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-500'}`}>
                                {s.class || 'Sem Turma'}
                              </span>
                            </td>
                            <td className="px-8 py-6 font-black text-indigo-600">{s.accuracy}%</td>
                            <td className="px-8 py-6 text-right">
                              <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => navigateToStudentHistory(s.id)} className="p-2 text-slate-400 hover:text-emerald-600 transition-colors" title='Ver Histórico'><History className="w-4 h-4" /></button>
                                <button onClick={() => openEditStudent(s)} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"><Edit3 className="w-4 h-4" /></button>
                                <button onClick={() => db.deleteUser(s.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredRankings.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-8 py-12 text-center text-slate-300 italic">Nenhum aluno encontrado para este filtro.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-black text-slate-800">Turmas Cadastradas</h3>
                    <button onClick={() => {setEditingClass(null); setClassForm(''); setShowClassModal(true)}} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100">
                      <Plus className="w-4 h-4" /> Nova Turma
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {classes.filter(c => classFilter === 'all' || c === classFilter).map(c => (
                      <div key={c} className="bg-slate-50 border border-slate-100 p-6 rounded-3xl flex flex-col justify-between hover:shadow-md transition-shadow">
                        <div>
                          <div className="flex justify-between items-start mb-4">
                            <h4 className="text-2xl font-black text-slate-800 tracking-tighter">{c}</h4>
                            <span className="bg-white border text-[10px] font-black px-2 py-1 rounded-lg text-slate-500">TURMA</span>
                          </div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                            {allStudents.filter(s => s.class === c).length} Alunos Associados
                          </p>
                        </div>
                        <div className="flex justify-end gap-2 mt-8">
                          <button onClick={() => openEditClass(c)} className="bg-white p-2.5 rounded-xl border text-slate-500 hover:text-indigo-600 transition-colors"><Edit3 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteClass(c)} className="bg-white p-2.5 rounded-xl border text-slate-500 hover:text-rose-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                    {classes.filter(c => classFilter === 'all' || c === classFilter).length === 0 && (
                      <div className="col-span-full py-20 text-center text-slate-300 italic">Nenhuma turma encontrada para este filtro.</div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-3">
                  <History className="text-indigo-600 w-6 h-6" />
                  Histórico Detalhado do Aluno
                </h3>
                {selectedStudentId && selectedStudentTests.length > 0 && (
                  <button 
                    onClick={handleExportPDF}
                    className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg"
                  >
                    <Download className="w-4 h-4" /> Exportar Relatório PDF
                  </button>
                )}
              </div>
              
              <div className="max-w-md mb-10">
                <label className="text-[10px] font-black uppercase text-slate-400 mb-2 ml-1 block tracking-widest">Selecionar Aluno</label>
                <select 
                  className="w-full p-4 bg-slate-50 rounded-2xl font-bold text-slate-700 border-none outline-none focus:ring-4 focus:ring-indigo-100 transition-all appearance-none cursor-pointer"
                  value={selectedStudentId || ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                >
                  <option value="">Escolha um estudante...</option>
                  {filteredRankings.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class || 'Sem Turma'})</option>)}
                </select>
              </div>

              {selectedStudentId && studentIndividualStats ? (
                <div className="space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="flex items-center gap-3 mb-2">
                        <Target className="w-4 h-4 text-indigo-600" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Média de Acertos</span>
                      </div>
                      <p className="text-3xl font-black text-slate-900">{studentIndividualStats.avgScore}%</p>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="flex items-center gap-3 mb-2">
                        <History className="w-4 h-4 text-emerald-600" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total de Testes</span>
                      </div>
                      <p className="text-3xl font-black text-slate-900">{studentIndividualStats.count}</p>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="flex items-center gap-3 mb-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tempo Médio</span>
                      </div>
                      <p className="text-3xl font-black text-slate-900">{Math.round(studentIndividualStats.totalTime / (studentIndividualStats.count || 1))}s</p>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="flex items-center gap-3 mb-2">
                        <BookOpen className="w-4 h-4 text-rose-600" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Melhor Pontuação</span>
                      </div>
                      <p className="text-3xl font-black text-slate-900">{studentIndividualStats.bestScore}%</p>
                    </div>
                  </div>

                  <div className="bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-100">
                    <h4 className="text-sm font-black text-slate-800 mb-8 uppercase tracking-tighter flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-indigo-600" />
                      Evolução de Performance (%)
                    </h4>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={progressData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#94a3b8', fontSize: 11}} 
                            dy={10} 
                          />
                          <YAxis 
                            domain={[0, 100]} 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#94a3b8', fontSize: 11}} 
                            unit="%" 
                          />
                          <Tooltip 
                             contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="score" 
                            stroke="#4f46e5" 
                            strokeWidth={3} 
                            dot={{ r: 4, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }} 
                            activeDot={{ r: 6 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="overflow-hidden border border-slate-100 rounded-3xl">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Data</th>
                          <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Modo</th>
                          <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Acertos</th>
                          <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Tempo</th>
                          <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Desempenho</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {selectedStudentTests.map(test => {
                          const perc = Math.round((test.score / test.totalQuestions) * 100);
                          return (
                            <tr key={test.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-3">
                                  <Calendar className="w-4 h-4 text-slate-300" />
                                  <span className="font-bold text-slate-700">{new Date(test.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                              </td>
                              <td className="px-8 py-6 text-center">
                                <span className="px-3 py-1 bg-slate-100 rounded-full text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                  {test.mode === 'ASSESSMENT' ? 'Avaliação' : 'Prática'}
                                </span>
                              </td>
                              <td className="px-8 py-6 text-center">
                                <span className="font-black text-slate-900">{test.score} <span className="text-slate-300 text-xs font-bold">/ {test.totalQuestions}</span></span>
                              </td>
                              <td className="px-8 py-6 text-center font-bold text-slate-600">
                                {Math.floor(test.timeSpent / 60)}:{(test.timeSpent % 60).toString().padStart(2, '0')}
                              </td>
                              <td className="px-8 py-6 text-right">
                                <div className={`inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                                  perc >= 90 ? 'bg-emerald-100 text-emerald-700' : 
                                  perc >= 70 ? 'bg-indigo-100 text-indigo-700' : 
                                  perc >= 50 ? 'bg-amber-100 text-amber-700' : 
                                  'bg-rose-100 text-rose-700'
                                }`}>
                                  {perc}%
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : selectedStudentId ? (
                <div className="py-20 text-center border-4 border-dashed rounded-[3rem] border-slate-50">
                  <p className="text-slate-300 font-bold italic">Este aluno ainda não realizou nenhum teste.</p>
                </div>
              ) : (
                <div className="py-20 text-center border-4 border-dashed rounded-[3rem] border-slate-50">
                  <p className="text-slate-300 font-bold italic">Selecione um aluno acima para visualizar seu histórico completo.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ia' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <h3 className="text-2xl font-black mb-8 tracking-tighter">Raio-X do Domínio</h3>
              <select 
                className="w-full p-4 mb-10 bg-slate-50 rounded-2xl font-bold text-slate-700 border-none outline-none focus:ring-4 focus:ring-indigo-100"
                value={selectedStudentId || ''}
                onChange={(e) => {setSelectedStudentId(e.target.value); setAiReport(null)}}
              >
                <option value="">Selecione um aluno...</option>
                {filteredRankings.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class || 'Sem Turma'})</option>)}
              </select>

              {selectedStudentId ? (
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" tick={{fill: '#94a3b8', fontSize: 10, fontWeight: '900'}} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Precisão" dataKey="A" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.6} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-80 flex flex-col items-center justify-center border-4 border-dashed rounded-[3rem] border-slate-100 text-slate-300 italic font-medium">
                    Escolha um aluno para ver o radar de desempenho
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-xl shadow-indigo-100">
                <h3 className="text-2xl font-black mb-4 tracking-tighter">Parecer Pedagógico IA</h3>
                <p className="opacity-80 mb-8 font-medium">Análise via Gemini 3 Pro para gerar trilhas de reforço automáticas.</p>
                <button 
                  disabled={!selectedStudentId || aiLoading}
                  onClick={generateAIInsights}
                  className="w-full bg-white text-indigo-600 py-4 rounded-2xl font-black text-lg hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                >
                  {aiLoading ? 'ANALISANDO PERFORMANCE...' : 'GERAR PARECER AGORA'}
                </button>
              </div>

              {aiReport && (
                <div className="bg-white p-10 rounded-[3rem] border-2 border-indigo-50 shadow-sm animate-in zoom-in">
                  <div className="flex justify-between items-center mb-6">
                      <span className="bg-indigo-100 text-indigo-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter">Relatório Emitido</span>
                      <button onClick={() => window.print()} className="text-slate-400 hover:text-indigo-600"><Settings2 className="w-5 h-5" /></button>
                  </div>
                  <div className="prose prose-indigo max-w-none text-slate-700 leading-relaxed font-medium italic whitespace-pre-wrap">
                      {aiReport}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showStudentModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
            <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in slide-in-from-bottom-5">
                <h3 className="text-2xl font-black mb-6 tracking-tighter">{editingStudent ? 'Editar Aluno' : 'Cadastrar Aluno'}</h3>
                <form onSubmit={handleSaveStudent} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Nome Completo</label>
                    <input required placeholder="Ex: João Silva" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold" value={studentForm.name} onChange={e => setStudentForm({...studentForm, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">E-mail de Acesso</label>
                    <input required type="email" placeholder="email@escola.com" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold" value={studentForm.email} onChange={e => setStudentForm({...studentForm, email: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Turma Associada</label>
                    <select required className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold appearance-none cursor-pointer" value={studentForm.class} onChange={e => setStudentForm({...studentForm, class: e.target.value})}>
                        <option value="">Selecione a Turma</option>
                        {classes.map(c => <option key={c} value={c}>{c}</option>)}
                        <option value="">Nenhuma</option>
                    </select>
                  </div>
                  <div className="flex gap-4 pt-4">
                      <button type="button" onClick={() => setShowStudentModal(false)} className="flex-1 font-bold text-slate-400 text-sm">Cancelar</button>
                      <button type="submit" className="flex-2 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-tighter">Salvar Alterações</button>
                  </div>
                </form>
            </div>
          </div>
        )}

        {showClassModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
            <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-10 shadow-2xl animate-in slide-in-from-bottom-5">
                <h3 className="text-2xl font-black mb-6 tracking-tighter">{editingClass ? 'Renomear Turma' : 'Nova Turma'}</h3>
                <form onSubmit={handleSaveClass} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Identificação da Turma</label>
                    <input required autoFocus placeholder="Ex: 5º Ano C" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold" value={classForm} onChange={e => setClassForm(e.target.value)} />
                  </div>
                  <div className="flex gap-4 pt-4">
                      <button type="button" onClick={() => setShowClassModal(false)} className="flex-1 font-bold text-slate-400 text-sm">Cancelar</button>
                      <button type="submit" className="flex-2 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-tighter">Salvar Turma</button>
                  </div>
                </form>
            </div>
          </div>
        )}
      </div>

      <div className="print-only print-container bg-white min-h-screen text-slate-900 font-sans">
        {selectedStudent && studentIndividualStats ? (
          <div className="space-y-8 p-10 max-w-4xl mx-auto">
            <div className="flex justify-between items-center border-b-4 border-indigo-600 pb-6 mb-8">
              <div className="flex items-center gap-4">
                <div className="bg-indigo-600 p-4 rounded-2xl text-white">
                  <School className="w-8 h-8" />
                </div>
                <div>
                  <h1 className="text-3xl font-black tracking-tighter text-indigo-600 uppercase">MathMaster <span className="text-slate-900">Education</span></h1>
                  <p className="text-sm font-bold text-slate-400 tracking-widest uppercase">{selectedStudent.school || 'Unidade Alpha'}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Data do Relatório</p>
                <p className="font-bold text-lg">{new Date().toLocaleDateString('pt-BR')}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200">
               <h2 className="text-xl font-black mb-4 uppercase tracking-tighter border-b border-slate-200 pb-2">Informações do Aluno</h2>
               <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nome do Estudante</p>
                    <p className="text-xl font-bold text-slate-900">{selectedStudent.name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Turma / Grupo</p>
                    <p className="text-xl font-bold text-slate-900">{selectedStudent.class || 'N/A'}</p>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-8">
               <div className="bg-white p-6 rounded-[2rem] border border-slate-200 h-80">
                  <h3 className="text-sm font-black uppercase text-slate-400 mb-6 text-center tracking-widest">Domínio por Tabuada</h3>
                  <div className="h-full w-full">
                    <ResponsiveContainer width="100%" height="80%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis dataKey="subject" tick={{fill: '#94a3b8', fontSize: 10, fontWeight: '900'}} />
                        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Precisão" dataKey="A" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.6} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
               </div>
               <div className="bg-white p-6 rounded-[2rem] border border-slate-200 h-80">
                  <h3 className="text-sm font-black uppercase text-slate-400 mb-6 text-center tracking-widest">Evolução dos Acertos (%)</h3>
                  <div className="h-full w-full">
                    <ResponsiveContainer width="100%" height="80%">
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

            <div className="grid grid-cols-4 gap-4">
                <div className="border border-slate-200 p-4 rounded-2xl text-center">
                   <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Total Testes</p>
                   <p className="text-2xl font-black">{studentIndividualStats.count}</p>
                </div>
                <div className="border border-slate-200 p-4 rounded-2xl text-center">
                   <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Acertos (Média)</p>
                   <p className="text-2xl font-black text-indigo-600">{studentIndividualStats.avgScore}%</p>
                </div>
                <div className="border border-slate-200 p-4 rounded-2xl text-center">
                   <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Tempo Médio</p>
                   <p className="text-2xl font-black">{Math.round(studentIndividualStats.totalTime / (studentIndividualStats.count || 1))}s</p>
                </div>
                <div className="border border-slate-200 p-4 rounded-2xl text-center">
                   <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Melhor Result.</p>
                   <p className="text-2xl font-black text-emerald-600">{studentIndividualStats.bestScore}%</p>
                </div>
            </div>

            <div>
              <h3 className="text-sm font-black uppercase text-slate-400 mb-4 tracking-widest">Histórico de Atividades</h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-200">
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase">Data</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase">Acertos</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase">Tempo</th>
                    <th className="px-4 py-3 text-right text-[10px] font-black uppercase">Aproveitamento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedStudentTests.map(test => (
                    <tr key={test.id}>
                      <td className="px-4 py-3 text-xs font-bold">{new Date(test.date).toLocaleDateString('pt-BR')}</td>
                      <td className="px-4 py-3 text-xs text-center">{test.score} / {test.totalQuestions}</td>
                      <td className="px-4 py-3 text-xs text-center">{test.timeSpent}s</td>
                      <td className="px-4 py-3 text-xs text-right font-black">{Math.round((test.score / test.totalQuestions) * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-12 pt-8 border-t border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Relatório Gerado Automaticamente por MathMaster SaaS. 
              {new Date().getFullYear()} © Todos os direitos reservados.
            </div>
          </div>
        ) : (
          <div className="p-20 text-center">Selecione um aluno para gerar o relatório.</div>
        )}
      </div>
    </>
  );
};

export default TeacherDashboard;
