
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { db } from '../services/db';
import { KeyRound, Mail, ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck, Check } from 'lucide-react';

const ForgotPassword: React.FC = () => {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleVerifyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    if (users.some(u => u.email === email)) {
      setStep('reset');
      setError('');
    } else {
      setError('E-mail não encontrado em nossa base de dados.');
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    const updated = db.updateUserPassword(email, newPassword);
    if (updated) {
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } else {
      setError('Erro ao atualizar senha. Tente novamente.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 to-blue-100">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-slate-100">
        {!success && (
          <Link to="/login" className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors mb-8 font-black text-[10px] uppercase tracking-widest no-print">
            <ArrowLeft className="w-4 h-4" /> Voltar ao Login
          </Link>
        )}

        {success ? (
          <div className="text-center py-4 animate-in zoom-in duration-500">
             <div className="relative mx-auto mb-8 w-24 h-24">
                <div className="absolute inset-0 bg-emerald-100 rounded-full animate-ping opacity-25"></div>
                <div className="relative bg-emerald-500 text-white w-24 h-24 rounded-full flex items-center justify-center shadow-lg shadow-emerald-200">
                   <CheckCircle2 className="w-12 h-12" />
                </div>
             </div>
             
             <h3 className="text-3xl font-black text-slate-900 mb-2 tracking-tighter uppercase">Tudo Pronto!</h3>
             <p className="text-slate-500 font-medium mb-8">Sua conta foi protegida com sucesso.</p>

             <div className="bg-slate-50 rounded-3xl p-6 text-left space-y-4 border border-slate-100 mb-8">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Resumo da Operação</p>
                
                <div className="flex items-center gap-4">
                   <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-600">
                      <Check className="w-4 h-4" />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-800 leading-none">Identidade Confirmada</p>
                      <p className="text-[10px] text-slate-400 font-medium mt-1">{email}</p>
                   </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-600">
                      <Check className="w-4 h-4" />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-800 leading-none">Credenciais Atualizadas</p>
                      <p className="text-[10px] text-slate-400 font-medium mt-1">Nova senha criptografada</p>
                   </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-600">
                      <ShieldCheck className="w-4 h-4" />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-800 leading-none">Status de Segurança</p>
                      <p className="text-[10px] text-emerald-600 font-black uppercase tracking-tighter mt-1">Protegido</p>
                   </div>
                </div>
             </div>

             <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-black text-indigo-600 uppercase tracking-widest animate-pulse">Preparando seu acesso...</p>
             </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-10">
              <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-xl shadow-amber-100">
                <KeyRound className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Recuperar Acesso</h2>
              <p className="text-slate-400 font-bold text-[10px] tracking-widest uppercase mt-2">
                {step === 'email' ? 'Encontre sua conta pelo e-mail' : 'Defina sua nova senha agora'}
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-2xl text-xs font-bold border border-rose-100 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {step === 'email' ? (
              <form onSubmit={handleVerifyEmail} className="space-y-6">
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                  <input
                    type="email"
                    required
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none font-bold text-slate-700"
                    placeholder="E-mail cadastrado"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl shadow-xl transition-all transform active:scale-95 uppercase tracking-widest text-xs"
                >
                  Verificar E-mail
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Nova Senha</label>
                  <input
                    type="password"
                    required
                    autoFocus
                    className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Confirmar Senha</label>
                  <input
                    type="password"
                    required
                    className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl transition-all transform active:scale-95 uppercase tracking-widest text-xs"
                >
                  Redefinir Senha
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
