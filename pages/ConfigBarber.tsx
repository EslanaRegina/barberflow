
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, BarberProfile, BarberConfig, BarberService } from '../types';

const ConfigBarber: React.FC<{ user: User }> = ({ user }) => {
  const [profile, setProfile] = useState<BarberProfile | null>(null);
  const [config, setConfig] = useState<BarberConfig>({
    daysOfWeek: [1,2,3,4,5],
    startHour: '09:00',
    endHour: '18:00',
    slotDuration: 30,
    dailyCap: 10,
    pauses: []
  });
  const [services, setServices] = useState<BarberService[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const prof = storage.getProfiles().find(p => p.userId === user.id);
    if (prof) {
      setProfile(prof);
      setConfig(prof.config);
      setServices(prof.services);
    }
  }, [user.id]);

  const handleSave = () => {
    const all = storage.getProfiles();
    const updated: BarberProfile = {
      userId: user.id,
      config,
      services
    };
    const newProfiles = all.filter(p => p.userId !== user.id).concat(updated);
    storage.setProfiles(newProfiles);
    setMessage('Configurações salvas com sucesso!');
    setTimeout(() => setMessage(''), 3000);
  };

  const toggleDay = (day: number) => {
    setConfig(prev => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day) 
        ? prev.daysOfWeek.filter(d => d !== day) 
        : [...prev.daysOfWeek, day]
    }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Configurações da Barbearia</h1>
          <p className="text-slate-500">Defina seus horários, regras de atendimento e serviços.</p>
        </div>
        <button 
          onClick={() => window.location.hash = '#/'}
          className="text-slate-500 hover:text-slate-900 flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Voltar
        </button>
      </div>

      {message && (
        <div className="bg-green-100 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Work Hours */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Horário de Trabalho</h2>
          
          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Dias da Semana</label>
            <div className="flex flex-wrap gap-2">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map((day, idx) => (
                <button
                  key={day}
                  onClick={() => toggleDay(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${config.daysOfWeek.includes(idx) ? 'bg-amber-500 text-slate-900' : 'bg-slate-100 text-slate-400'}`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Início</label>
              <input 
                type="time" 
                value={config.startHour}
                onChange={e => setConfig({...config, startHour: e.target.value})}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Término</label>
              <input 
                type="time" 
                value={config.endHour}
                onChange={e => setConfig({...config, endHour: e.target.value})}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Duração Slot (min)</label>
              <input 
                type="number" 
                value={config.slotDuration}
                onChange={e => setConfig({...config, slotDuration: parseInt(e.target.value)})}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Limite Diário</label>
              <input 
                type="number" 
                value={config.dailyCap}
                onChange={e => setConfig({...config, dailyCap: parseInt(e.target.value)})}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2"
              />
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900">Serviços Oferecidos</h2>
            <button 
              onClick={() => setServices([...services, { id: Date.now().toString(), name: 'Novo Serviço', price: 0, duration: 30 }])}
              className="text-amber-600 font-bold text-sm"
            >
              + Adicionar
            </button>
          </div>

          <div className="space-y-3">
            {services.map((s, idx) => (
              <div key={s.id} className="flex gap-2 items-center p-3 bg-slate-50 rounded-xl">
                <input 
                  type="text" 
                  value={s.name}
                  onChange={e => {
                    const next = [...services];
                    next[idx].name = e.target.value;
                    setServices(next);
                  }}
                  className="flex-1 text-sm bg-transparent border-none focus:ring-0 font-medium"
                />
                <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-md border border-slate-200">
                  <span className="text-xs text-slate-400">R$</span>
                  <input 
                    type="number" 
                    value={s.price}
                    onChange={e => {
                      const next = [...services];
                      next[idx].price = parseFloat(e.target.value);
                      setServices(next);
                    }}
                    className="w-16 text-sm bg-transparent border-none focus:ring-0 text-right font-bold"
                  />
                </div>
                <button 
                  onClick={() => setServices(services.filter((_, i) => i !== idx))}
                  className="text-red-400 hover:text-red-600 p-1"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex justify-end pt-4">
        <button 
          onClick={handleSave}
          className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-8 py-3 rounded-xl font-bold shadow-lg shadow-amber-500/20 transition"
        >
          Salvar Todas as Alterações
        </button>
      </div>
    </div>
  );
};

export default ConfigBarber;
