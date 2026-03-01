
import React, { useState, useEffect, createContext, useContext } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { User } from './types';
import { db } from './services/db';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import MathTest from './pages/MathTest';

interface AuthContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

const ProtectedRoute = ({ children, role }: { children: React.ReactNode, role?: string }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return <>{children}</>;
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(db.getCurrentUser());

  const login = (userData: User) => {
    setUser(userData);
    db.setCurrentUser(userData);
  };

  const logout = () => {
    setUser(null);
    db.setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <Router>
        <div className="min-h-screen bg-slate-50 flex flex-col">
          {user && (
            <header className="bg-indigo-600 text-white shadow-lg sticky top-0 z-50">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="bg-white p-2 rounded-lg text-indigo-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                  </div>
                  <h1 className="text-xl font-bold tracking-tight">MathMaster</h1>
                </div>
                <nav className="flex items-center space-x-6">
                  {user.role === 'STUDENT' ? (
                    <Link to="/dashboard" className="hover:text-indigo-200 font-medium">Meu Progresso</Link>
                  ) : (
                    <Link to="/teacher" className="hover:text-indigo-200 font-medium">Painel Professor</Link>
                  )}
                  <button onClick={logout} className="bg-indigo-500 hover:bg-indigo-400 px-4 py-2 rounded-md transition-colors text-sm font-semibold">Sair</button>
                </nav>
              </div>
            </header>
          )}

          <main className="flex-grow">
            <Routes>
              <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
              <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/" />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/" element={
                user ? (user.role === 'STUDENT' ? <Navigate to="/dashboard" /> : <Navigate to="/teacher" />) : <Navigate to="/login" />
              } />
              <Route path="/dashboard" element={<ProtectedRoute role="STUDENT"><StudentDashboard /></ProtectedRoute>} />
              <Route path="/test" element={<ProtectedRoute role="STUDENT"><MathTest /></ProtectedRoute>} />
              <Route path="/teacher" element={<ProtectedRoute role="TEACHER"><TeacherDashboard /></ProtectedRoute>} />
            </Routes>
          </main>

          <footer className="bg-white border-t py-8">
            <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
              <p>&copy; 2024 MathMaster SaaS Platform. Desenvolvido para transformar a educação matemática.</p>
            </div>
          </footer>
        </div>
      </Router>
    </AuthContext.Provider>
  );
};

export default App;
