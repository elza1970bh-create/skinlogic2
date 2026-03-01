import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import { db } from '../services/db';
import { AlertCircle, Lock, Mail } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    const user = users.find(u => u.email === email);

    if (!user) {
      triggerError('Este e-mail não está cadastrado em nossa plataforma.');
      return;
    }

    if (user.password !== password) {
      triggerError('Senha incorreta. Tente novamente ou recupere sua senha.');
      return;
    }

    login(user);
    navigate('/');
  };

  const triggerError = (msg: string) => {
    setError(msg);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
    setPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 to-blue-100">
      <div className={`max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-slate-100 transition-transform ${isShaking ? 'animate-shake' : ''}`}>
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-xl shadow-indigo-100">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">BEM-VINDO</h2>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-2">Portal de Domínio da Tabuada</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-2xl text-xs font-bold border border-rose-100 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="email"
              required
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none font-bold text-slate-700"
              placeholder="Seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="password"
              required
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none font-bold text-slate-700"
              placeholder="Sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            {/* Fix: removed invalid 'size' prop from Link as it's not supported by react-router-dom Link component */}
            <Link to="/forgot-password" className="text-xs font-black text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-tighter">
              Esqueceu a senha?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-100 transition-all transform active:scale-95 uppercase tracking-widest text-xs"
          >
            Entrar no Portal
          </button>
        </form>

        <p className="mt-10 text-center text-slate-400 text-xs font-bold">
          Novo por aqui? <Link to="/signup" className="text-indigo-600 font-black hover:underline underline-offset-4">CRIAR CONTA GRÁTIS</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;