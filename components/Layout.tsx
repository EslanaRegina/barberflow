
import React, { useState, useEffect } from 'react';
import { User, UserRole, AppNotification } from '../types';
import { storage } from '../services/storage';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, children }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (user) {
      const interval = setInterval(() => {
        const all = storage.getNotifications();
        setNotifications(all.filter(n => n.userId === user.id));
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    const all = storage.getNotifications();
    const updated = all.map(n => n.userId === user?.id ? { ...n, read: true } : n);
    storage.setNotifications(updated);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav className="bg-slate-900 text-white shadow-lg sticky top-0 z-50 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div 
              className="flex items-center gap-2 cursor-pointer" 
              onClick={() => window.location.hash = '#/'}
            >
              <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center font-bold text-slate-900 shadow-lg shadow-amber-500/20">B</div>
              <span className="text-xl font-bold tracking-tight">BarberFlow</span>
            </div>

            <div className="hidden md:flex items-center gap-6">
              {user?.role === UserRole.BARBER ? (
                <>
                  <button onClick={() => window.location.hash = '#/dashboard'} className="text-sm font-bold transition hover:text-amber-500">Agenda</button>
                  <button onClick={() => window.location.hash = '#/financeiro'} className="text-sm font-bold transition hover:text-amber-500">Financeiro</button>
                  {user.isOwner && <button onClick={() => window.location.hash = '#/team'} className="text-sm font-bold transition hover:text-amber-500">Equipe</button>}
                </>
              ) : (
                <button onClick={() => window.location.hash = '#/'} className="text-sm font-medium text-slate-300 hover:text-white transition">Agendar</button>
              )}
              
              {user ? (
                <div className="flex items-center gap-4">
                  {/* Sino de Notificações */}
                  <button 
                    onClick={() => { setIsNotifOpen(true); markAllAsRead(); }}
                    className="relative p-2 text-slate-400 hover:text-white transition"
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-slate-900 animate-bounce">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <div className="h-4 w-px bg-slate-700 mx-1"></div>
                  <span className="text-sm text-slate-400">Olá, <span className="text-white font-medium">{user.nomeCompleto.split(' ')[0]}</span></span>
                  <button 
                    onClick={onLogout}
                    className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-xs font-bold transition border border-slate-700"
                  >
                    Sair
                  </button>
                </div>
              ) : (
                <button onClick={() => window.location.hash = '#/login'} className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-5 py-2 rounded-xl text-sm font-bold transition">Entrar</button>
              )}
            </div>

            <div className="md:hidden flex items-center gap-4">
              {user && (
                <button onClick={() => { setIsNotifOpen(true); markAllAsRead(); }} className="relative p-2 text-slate-400">
                   <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                   {unreadCount > 0 && <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full"></span>}
                </button>
              )}
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 rounded-md text-slate-400 hover:text-white">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {isMenuOpen ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Notif Drawer */}
      {isNotifOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsNotifOpen(false)}></div>
          <div className="relative w-full max-w-sm bg-white h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-black text-slate-900">Notificações</h2>
              <button onClick={() => setIsNotifOpen(false)} className="p-2 bg-slate-50 rounded-xl"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="py-20 text-center text-slate-400 font-medium italic">Sua caixa de entrada está vazia.</div>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className={`p-4 rounded-2xl border ${n.read ? 'bg-white border-slate-100' : 'bg-amber-50 border-amber-100'} transition-all`}>
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-black text-slate-900 text-sm">{n.title}</p>
                      <span className="text-[9px] font-bold text-slate-400">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 mt-12 text-center text-slate-500 text-xs">
        <p className="font-bold text-slate-900 mb-1">BarberFlow SaaS</p>
        <p>&copy; {new Date().getFullYear()} - Todos os direitos reservados - Maceió/AL</p>
      </footer>
    </div>
  );
};

export default Layout;
