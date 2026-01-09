
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, BarberProfile, BarberService } from '../types';

const ManageServices: React.FC<{ user: User }> = ({ user }) => {
  const [profile, setProfile] = useState<BarberProfile | null>(null);
  const [services, setServices] = useState<BarberService[]>([]);
  const [message, setMessage] = useState('');

  // Editing State
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [tempService, setTempService] = useState<BarberService | null>(null);

  useEffect(() => {
    const prof = storage.getProfiles().find(p => p.userId === user.id);
    if (prof) {
      setProfile(prof);
      setServices(prof.services);
    }
  }, [user.id]);

  const saveToStorage = (updatedServices: BarberService[]) => {
    const all = storage.getProfiles();
    if (!profile) return;
    const updatedProfile: BarberProfile = {
      ...profile,
      services: updatedServices
    };
    const newProfiles = all.map(p => p.userId === user.id ? updatedProfile : p);
    storage.setProfiles(newProfiles);
    setServices(updatedServices);
    setProfile(updatedProfile);
  };

  const handleAddService = () => {
    const newService: BarberService = {
      id: Date.now().toString(),
      name: 'Novo Serviço',
      price: 0,
      duration: 30
    };
    const updated = [...services, newService];
    saveToStorage(updated);
    setEditingServiceId(newService.id);
    setTempService(newService);
  };

  const handleRemoveService = (id: string) => {
    if (confirm('Deseja remover este serviço? Isso não afetará agendamentos já realizados.')) {
      const updated = services.filter(s => s.id !== id);
      saveToStorage(updated);
      setMessage('Serviço removido com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const startEdit = (service: BarberService) => {
    setEditingServiceId(service.id);
    setTempService({ ...service });
  };

  const saveEdit = () => {
    if (!tempService) return;
    if (!tempService.name.trim()) {
      alert('O nome do serviço não pode ser vazio.');
      return;
    }
    const updated = services.map(s => s.id === tempService.id ? tempService : s);
    saveToStorage(updated);
    setEditingServiceId(null);
    setTempService(null);
    setMessage('Serviço atualizado!');
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Gestão de Serviços</h1>
          <p className="text-slate-500 font-medium">Personalize sua oferta de cortes e tratamentos.</p>
        </div>
        <button 
          onClick={() => window.location.hash = '#/'}
          className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl font-bold transition flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Voltar
        </button>
      </header>

      {message && (
        <div className="bg-green-50 border border-green-100 text-green-700 px-4 py-3 rounded-2xl flex items-center gap-2 animate-bounce">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          <span className="font-bold">{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-8 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-xl font-black text-slate-900">Seus Serviços</h2>
            <button 
              onClick={handleAddService}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-2.5 rounded-2xl font-black shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
              Adicionar Novo
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {services.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-medium italic">
                Nenhum serviço cadastrado ainda. Comece adicionando um acima!
              </div>
            ) : (
              services.map(s => (
                <div key={s.id} className="p-6 transition-all hover:bg-slate-50/50">
                  {editingServiceId === s.id && tempService ? (
                    <div className="space-y-4 animate-in slide-in-from-top-2">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-1">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Nome do Serviço</label>
                          <input 
                            type="text"
                            className="w-full bg-white border border-slate-200 rounded-xl p-3 font-bold outline-none focus:ring-4 focus:ring-amber-500/10 transition"
                            value={tempService.name}
                            onChange={e => setTempService({...tempService, name: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Preço (R$)</label>
                          <input 
                            type="number"
                            className="w-full bg-white border border-slate-200 rounded-xl p-3 font-bold outline-none focus:ring-4 focus:ring-amber-500/10 transition"
                            value={tempService.price}
                            onChange={e => setTempService({...tempService, price: parseFloat(e.target.value) || 0})}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Duração (minutos)</label>
                          <input 
                            type="number"
                            className="w-full bg-white border border-slate-200 rounded-xl p-3 font-bold outline-none focus:ring-4 focus:ring-amber-500/10 transition"
                            value={tempService.duration}
                            onChange={e => setTempService({...tempService, duration: parseInt(e.target.value) || 0})}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <button 
                          onClick={() => { setEditingServiceId(null); setTempService(null); }}
                          className="px-6 py-2 rounded-xl text-slate-500 font-bold hover:bg-slate-100 transition"
                        >
                          Cancelar
                        </button>
                        <button 
                          onClick={saveEdit}
                          className="px-8 py-2.5 bg-slate-900 text-white rounded-xl font-black shadow-lg hover:bg-slate-800 transition"
                        >
                          Salvar Alterações
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 font-black text-lg">
                          {s.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-slate-900">{s.name}</h3>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-tighter">{s.duration} minutos</span>
                            <span className="text-slate-200">•</span>
                            <span className="text-lg font-black text-amber-600">R$ {s.price.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => startEdit(s)}
                          className="p-3 bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-700 rounded-2xl transition shadow-sm"
                          title="Editar"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                        <button 
                          onClick={() => handleRemoveService(s.id)}
                          className="p-3 bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-2xl transition shadow-sm"
                          title="Excluir"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <footer className="flex justify-center pt-8">
        <p className="text-xs text-slate-400 font-bold uppercase tracking-[0.2em]">
          BarberFlow • Gestão Profissional de Serviços
        </p>
      </footer>
    </div>
  );
};

export default ManageServices;
