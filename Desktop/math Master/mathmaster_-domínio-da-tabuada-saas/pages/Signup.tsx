
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { db } from '../services/db';
import { UserRole } from '../types';
import { UserPlus, ShieldCheck, AlertCircle } from 'lucide-react';

const Signup: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'STUDENT' as UserRole,
    school: '',
    class: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    
    if (formData.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem. Verifique e tente novamente.');
      return;
    }

    if (users.some(u => u.email === formData.email)) {
      setError('Este e-mail já está em uso em outra conta.');
      return;
    }

    const { confirmPassword, ...userData } = formData;
    const newUser = {
      id: Date.now().toString(),
      ...userData
    };

    db.saveUsers([...users, newUser]);
    alert('Sua conta foi criada! Agora você pode entrar.');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 to-blue-100">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-slate-100 my-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-xl shadow-indigo-100">
            <UserPlus className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Nova Conta</h2>
          <p className="text-slate-400 font-bold text-[10px] tracking-widest uppercase mt-2">Comece sua evolução matemática</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-2xl text-xs font-bold border border-rose-100 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Nome Completo</label>
            <input
              required
              className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700 border-2 border-transparent transition-all"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">E-mail</label>
            <input
              type="email"
              required
              className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700 border-2 border-transparent transition-all"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Senha</label>
              <input
                type="password"
                required
                className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700 border-2 border-transparent transition-all"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Confirmar</label>
              <input
                type="password"
                required
                className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700 border-2 border-transparent transition-all"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Eu sou...</label>
            <select
              className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700 border-2 border-transparent transition-all appearance-none cursor-pointer"
              value={formData.role}
              onChange={(e) => setFormData({...formData, role: e.target.value as UserRole})}
            >
              <option value="STUDENT">Estudante</option>
              <option value="TEACHER">Professor(a)</option>
            </select>
          </div>

          {formData.role === 'STUDENT' && (
            <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Escola</label>
                <input
                  required
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700"
                  value={formData.school}
                  onChange={(e) => setFormData({...formData, school: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1 block tracking-widest">Turma</label>
                <input
                  required
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 font-bold text-slate-700"
                  value={formData.class}
                  onChange={(e) => setFormData({...formData, class: e.target.value})}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-100 transition-all transform active:scale-95 uppercase tracking-widest text-xs mt-4 flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" /> Criar Minha Conta
          </button>
        </form>

        <p className="mt-8 text-center text-slate-400 text-xs font-bold">
          Já possui conta? <Link to="/login" className="text-indigo-600 font-black hover:underline underline-offset-4">FAZER LOGIN</Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
