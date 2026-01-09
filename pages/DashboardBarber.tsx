
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, Appointment, AppointmentStatus, BarberProfile, WaitlistEntry } from '../types';
import { NotificationService } from '../services/NotificationService';

interface BarberDashboardProps {
  user: User;
}

const DashboardBarber: React.FC<BarberDashboardProps> = ({ user }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [profile, setProfile] = useState<BarberProfile | null>(null);
  
  // Modais
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [selectedDetailApp, setSelectedDetailApp] = useState<Appointment | null>(null);
  const [showWaitlistModal, setShowWaitlistModal] = useState(false);

  // Form Fila de Espera
  const [waitlistForm, setWaitlistForm] = useState({ name: '', phone: '', serviceId: '' });
  
  useEffect(() => {
    refreshData();
    const timer = setInterval(refreshData, 10000); // Atualiza tempos de espera
    return () => clearInterval(timer);
  }, [user.id]);

  const refreshData = () => {
    setAppointments(storage.getAppointments().filter(a => a.barberId === user.id));
    setWaitlist(storage.getWaitlist().filter(w => w.barberId === user.id));
    setProfile(storage.getProfiles().find(p => p.userId === user.id) || null);
  };

  const updateAppStatus = (id: string, newStatus: AppointmentStatus) => {
    const all = storage.getAppointments();
    const app = all.find(a => a.id === id);
    const updated = all.map(a => a.id === id ? { ...a, status: newStatus } : a);
    storage.setAppointments(updated);

    if (newStatus === AppointmentStatus.CANCELLED && app?.clientId) {
      const timeStr = new Date(app.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      NotificationService.send(
        app.clientId,
        'Agendamento Cancelado',
        `Seu agendamento para hoje às ${timeStr} foi cancelado pelo barbeiro.`,
        'CANCELLATION'
      );
    }
    refreshData();
  };

  const handleAddToWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistForm.name || !waitlistForm.serviceId) return;

    const newEntry: WaitlistEntry = {
      id: Date.now().toString(),
      barberId: user.id,
      clientName: waitlistForm.name,
      clientPhone: waitlistForm.phone,
      serviceId: waitlistForm.serviceId,
      createdAt: new Date().toISOString()
    };

    const currentList = storage.getWaitlist();
    storage.setWaitlist([...currentList, newEntry]);
    setShowWaitlistModal(false);
    setWaitlistForm({ name: '', phone: '', serviceId: '' });
    refreshData();
  };

  const handlePromoteFromWaitlist = (entry: WaitlistEntry) => {
    const service = profile?.services.find(s => s.id === entry.serviceId);
    const now = new Date();
    
    const newApp: Appointment = {
      id: Date.now().toString(),
      barberId: user.id,
      clientName: entry.clientName,
      clientPhone: entry.clientPhone,
      serviceId: entry.serviceId,
      startTime: now.toISOString(),
      endTime: new Date(now.getTime() + (service?.duration || 30) * 60000).toISOString(),
      status: AppointmentStatus.COMPLETED,
      value: service?.price || 0,
      createdAt: now.toISOString()
    };

    // Salva agendamento e remove da fila
    storage.setAppointments([...storage.getAppointments(), newApp]);
    storage.setWaitlist(storage.getWaitlist().filter(w => w.id !== entry.id));
    refreshData();
  };

  const handleRemoveFromWaitlist = (id: string) => {
    if (confirm('Remover cliente da fila de espera?')) {
      storage.setWaitlist(storage.getWaitlist().filter(w => w.id !== id));
      refreshData();
    }
  };

  // Fix: Implemented handleConfirmCompletion to update status and close modal
  const handleConfirmCompletion = () => {
    if (selectedAppId) {
      updateAppStatus(selectedAppId, AppointmentStatus.COMPLETED);
      setShowConfirmModal(false);
      setSelectedAppId(null);
    }
  };

  const getTimeWaiting = (createdAt: string) => {
    const diff = Math.floor((new Date().getTime() - new Date(createdAt).getTime()) / 60000);
    if (diff < 1) return 'Agora';
    if (diff < 60) return `${diff} min`;
    return `${Math.floor(diff / 60)}h ${diff % 60}m`;
  };

  const upcomingAppointments = appointments
    .filter(a => a.status === AppointmentStatus.SCHEDULED && new Date(a.startTime) >= new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const top3Upcoming = upcomingAppointments.slice(0, 3);
  const users = storage.getUsers();

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <header className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Agenda de Atendimentos</h1>
          <p className="text-slate-500 font-medium">Gerencie sua agenda e fila de espera.</p>
        </div>
        <button 
          onClick={() => setShowWaitlistModal(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-2xl text-sm font-black transition shadow-xl active:scale-95 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Adicionar Walk-in
        </button>
      </header>

      {/* Grid Principal: Fila de Espera + Agenda Imediata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* FILA DE ESPERA (4 Colunas) */}
        <section className="lg:col-span-4 space-y-4">
          <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest px-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            Fila de Espera ({waitlist.length})
          </h2>
          
          <div className="space-y-3">
            {waitlist.length === 0 ? (
              <div className="bg-slate-100/50 border-2 border-dashed border-slate-200 rounded-[2rem] p-8 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">
                Fila vazia
              </div>
            ) : (
              waitlist.map(entry => {
                const service = profile?.services.find(s => s.id === entry.serviceId);
                return (
                  <div key={entry.id} className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm group hover:border-amber-400 transition-all flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center font-black">
                        {entry.clientName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 leading-none">{entry.clientName}</p>
                        <p className="text-[10px] font-bold text-amber-500 uppercase mt-1">Aguardando {getTimeWaiting(entry.createdAt)}</p>
                        <p className="text-[9px] text-slate-400 font-medium">{service?.name}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => handlePromoteFromWaitlist(entry)}
                        className="w-8 h-8 bg-green-50 text-green-600 rounded-lg flex items-center justify-center hover:bg-green-600 hover:text-white transition shadow-sm"
                        title="Atender Agora"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </button>
                      <button 
                        onClick={() => handleRemoveFromWaitlist(entry.id)}
                        className="w-8 h-8 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition shadow-sm"
                        title="Remover"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* PRÓXIMOS ATENDIMENTOS (8 Colunas) */}
        <section className="lg:col-span-8 space-y-4">
          <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest px-2 flex items-center gap-2">
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
            Agenda Imediata
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {top3Upcoming.length === 0 ? (
              <div className="sm:col-span-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] p-12 text-center text-slate-400 font-bold text-sm">
                Nenhum agendamento para as próximas horas.
              </div>
            ) : (
              top3Upcoming.map(app => {
                const client = app.clientId ? users.find(u => u.id === app.clientId) : null;
                const service = profile?.services.find(s => s.id === app.serviceId);
                return (
                  <div 
                    key={app.id} 
                    onClick={() => setSelectedDetailApp(app)}
                    className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between group hover:shadow-md hover:border-amber-200 cursor-pointer transition-all min-h-[140px]"
                  >
                    <div className="flex justify-between items-start">
                      <div className="w-10 h-10 bg-amber-500 text-slate-900 rounded-xl flex flex-col items-center justify-center font-black leading-none">
                        <span className="text-[8px] uppercase opacity-70">Hora</span>
                        <span className="text-xs">{new Date(app.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedAppId(app.id); setShowConfirmModal(true); }}
                        className="w-8 h-8 bg-slate-900 text-white rounded-lg flex items-center justify-center hover:bg-green-600 transition shadow-lg"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </button>
                    </div>
                    <div className="mt-4">
                      <p className="font-black text-slate-900 text-sm truncate">{client?.nomeCompleto || app.clientName || 'Visitante'}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase truncate">{service?.name || 'Serviço'}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
        {/* LISTA COMPLETA (12 Colunas) */}
        <div className="lg:col-span-12 space-y-4">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-3">
             Agenda Completa
          </h2>
          {upcomingAppointments.length === 0 ? (
             <div className="bg-white border-2 border-dashed border-slate-200 rounded-[2.5rem] p-16 text-center">
                <p className="text-slate-400 font-black uppercase tracking-widest text-sm">Nenhum agendamento futuro</p>
             </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 divide-y overflow-hidden shadow-sm">
              {upcomingAppointments.map(app => {
                const registeredClient = app.clientId ? users.find(u => u.id === app.clientId) : null;
                const clientDisplayName = registeredClient ? registeredClient.nomeCompleto : (app.clientName || 'Visitante');
                const service = profile?.services.find(s => s.id === app.serviceId);
                
                return (
                  <div key={app.id} className="p-5 hover:bg-slate-50/50 transition-colors cursor-pointer flex items-center justify-between" onClick={() => setSelectedDetailApp(app)}>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black text-lg">
                        {clientDisplayName.charAt(0)}
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900 text-sm">{clientDisplayName}</span>
                          {!app.clientId && <span className="text-[8px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded-md border border-slate-200 font-black uppercase">Visitante</span>}
                        </div>
                        <p className="text-[10px] text-slate-400 font-black uppercase">{service?.name} • <span className="text-amber-600">{new Date(app.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={(e) => { e.stopPropagation(); setSelectedAppId(app.id); setShowConfirmModal(true); }} className="p-2 bg-green-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7"/></svg></button>
                      <button onClick={(e) => { e.stopPropagation(); if(confirm('Cancelar?')) updateAppStatus(app.id, AppointmentStatus.CANCELLED); }} className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M6 18L18 6M6 6l12 12"/></svg></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Adicionar à Fila de Espera */}
      {showWaitlistModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-lg font-black uppercase tracking-widest">Fila de Espera</h3>
              <button onClick={() => setShowWaitlistModal(false)} className="p-2 hover:bg-slate-800 rounded-xl transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M6 18L18 6M6 6l12 12"/></svg></button>
            </div>
            <form onSubmit={handleAddToWaitlist} className="p-6 space-y-4">
              <input 
                type="text" placeholder="Nome do Cliente" 
                className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none"
                value={waitlistForm.name} onChange={e => setWaitlistForm({...waitlistForm, name: e.target.value})}
              />
              <input 
                type="tel" placeholder="WhatsApp (Opcional)" 
                className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none"
                value={waitlistForm.phone} onChange={e => setWaitlistForm({...waitlistForm, phone: e.target.value})}
              />
              <select 
                className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none"
                value={waitlistForm.serviceId} onChange={e => setWaitlistForm({...waitlistForm, serviceId: e.target.value})}
              >
                <option value="">Selecione o Serviço</option>
                {profile?.services.map(s => <option key={s.id} value={s.id}>{s.name} - R$ {s.price}</option>)}
              </select>
              <button type="submit" className="w-full bg-amber-500 text-slate-900 py-4 rounded-2xl font-black shadow-lg transition active:scale-95">Colocar na Fila</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Detalhes do Agendamento */}
      {selectedDetailApp && (() => {
        const client = selectedDetailApp.clientId ? users.find(u => u.id === selectedDetailApp.clientId) : null;
        const service = profile?.services.find(s => s.id === selectedDetailApp.serviceId);
        const clientPhone = client?.telefone || selectedDetailApp.clientPhone || 'Não informado';
        const clientName = client?.nomeCompleto || selectedDetailApp.clientName || 'Visitante';
        return (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden p-8 space-y-6">
               <div className="flex justify-between items-center">
                  <h3 className="text-xl font-black">Detalhes</h3>
                  <button onClick={() => setSelectedDetailApp(null)} className="p-2 bg-slate-100 rounded-xl transition"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M6 18L18 6M6 6l12 12"/></svg></button>
               </div>
               <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center font-black text-2xl">{clientName.charAt(0)}</div>
                  <div><h4 className="text-lg font-black text-slate-900">{clientName}</h4><p className="text-sm font-bold text-slate-500">{clientPhone}</p></div>
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Serviço</p>
                    <p className="text-sm font-black text-slate-900">{service?.name}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor</p>
                    <p className="text-sm font-black text-amber-600">R$ {selectedDetailApp.value.toFixed(2)}</p>
                  </div>
               </div>
               <button onClick={() => { setSelectedAppId(selectedDetailApp.id); setShowConfirmModal(true); setSelectedDetailApp(null); }} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black transition active:scale-95">Concluir Atendimento</button>
            </div>
          </div>
        );
      })()}

      {/* Modal: Confirmação Finalização */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-500"><svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7"/></svg></div>
            <h3 className="text-2xl font-black text-slate-900">Finalizar?</h3>
            <div className="flex flex-col gap-3">
              <button onClick={handleConfirmCompletion} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black transition active:scale-95">Sim, Finalizar</button>
              <button onClick={() => setShowConfirmModal(false)} className="w-full bg-slate-100 text-slate-500 py-3 rounded-2xl font-bold transition">Agora não</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardBarber;
