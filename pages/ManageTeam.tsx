
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, UserRole, BarberProfile } from '../types';

const ManageTeam: React.FC<{ user: User }> = ({ user }) => {
  const [team, setTeam] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    telefone: ''
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    refreshTeam();
  }, [user.id]);

  const refreshTeam = () => {
    const users = storage.getUsers();
    setTeam(users.filter(u => u.ownerId === user.id && u.role === UserRole.BARBER));
  };

  const handleAddBarber = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.nome || !formData.email || !formData.senha) {
      setError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const allUsers = storage.getUsers();
    if (allUsers.find(u => u.email === formData.email)) {
      setError('Este e-mail já está sendo utilizado.');
      return;
    }

    const newBarberId = Date.now().toString();
    const newBarber: User = {
      id: newBarberId,
      role: UserRole.BARBER,
      nomeCompleto: formData.nome,
      email: formData.email,
      senha: formData.senha,
      telefone: formData.telefone,
      ownerId: user.id
    };

    // Initialize profile for the new barber
    const newProfile: BarberProfile = {
      userId: newBarberId,
      config: {
        daysOfWeek: [1, 2, 3, 4, 5],
        startHour: '09:00',
        endHour: '18:00',
        slotDuration: 30,
        dailyCap: 10,
        pauses: []
      },
      services: [{ id: 's-default', name: 'Corte Padrão', price: 30, duration: 30 }]
    };

    storage.setUsers([...allUsers, newBarber]);
    storage.setProfiles([...storage.getProfiles(), newProfile]);
    
    setMessage('Novo barbeiro adicionado com sucesso!');
    setFormData({ nome: '', email: '', senha: '', telefone: '' });
    setShowAddModal(false);
    refreshTeam();
    setTimeout(() => setMessage(''), 3000);
  };

  if (!user.isOwner) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Acesso Restrito</h2>
        <p className="text-slate-500">Apenas donos de barbearia podem gerenciar a equipe.</p>
        <button onClick={() => window.location.hash = '#/dashboard'} className="text-amber-600 font-bold hover:underline">Voltar para Agenda</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Gerenciar Equipe</h1>
          <p className="text-slate-500 font-medium">Adicione e visualize os barbeiros da sua unidade.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-3 rounded-2xl font-black shadow-lg shadow-amber-500/20 transition flex items-center gap-2 w-full sm:w-auto justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Adicionar Barbeiro
        </button>
      </header>

      {message && (
        <div className="bg-green-50 border border-green-100 text-green-700 px-4 py-3 rounded-2xl flex items-center gap-2 animate-bounce">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          <span className="font-bold">{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 text-white p-6 rounded-[2rem] border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-amber-500 text-slate-900 rounded-2xl flex items-center justify-center font-black text-xl mb-4">
              {user.nomeCompleto.charAt(0)}
            </div>
            <h3 className="text-lg font-black">{user.nomeCompleto}</h3>
            <p className="text-amber-500 text-[10px] font-black uppercase tracking-widest mt-1">Dono / Barbeiro Principal</p>
          </div>
          <div className="mt-6 pt-6 border-t border-white/10 text-xs text-slate-400 font-medium">
            Gerencia toda a barbearia e equipe.
          </div>
        </div>

        {team.map(member => (
          <div key={member.id} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between group hover:border-amber-400 transition-all">
            <div>
              <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-xl text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-600 transition-all">
                {member.nomeCompleto.charAt(0)}
              </div>
              <h3 className="text-lg font-black text-slate-900 mt-4">{member.nomeCompleto}</h3>
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Equipe</p>
              <div className="mt-3 space-y-1">
                <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                  {member.email}
                </p>
                <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                  {member.telefone || 'Sem telefone'}
                </p>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-slate-100 flex gap-2">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Membro desde {new Date().getFullYear()}</span>
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black">Novo Barbeiro</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expanda sua equipe</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-800 rounded-xl transition">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleAddBarber} className="p-8 space-y-5">
              {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-[10px] font-black border border-red-100 uppercase text-center">{error}</div>}
              
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Nome Completo *</label>
                <input 
                  type="text" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                  value={formData.nome}
                  onChange={e => setFormData({...formData, nome: e.target.value})}
                  placeholder="Nome do profissional"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">E-mail de Acesso *</label>
                <input 
                  type="email" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  placeholder="barbeiro@exemplo.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Senha Inicial *</label>
                  <input 
                    type="password" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                    value={formData.senha}
                    onChange={e => setFormData({...formData, senha: e.target.value})}
                    placeholder="••••••"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">WhatsApp</label>
                  <input 
                    type="tel" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                    value={formData.telefone}
                    onChange={e => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(82) 9..."
                  />
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-2xl font-black text-base shadow-xl transition-all active:scale-95"
                >
                  Cadastrar Barbeiro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageTeam;
