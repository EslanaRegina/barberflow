
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, Appointment, BarberProfile, UserRole, AppointmentStatus, BarberService } from '../types';
import { NotificationService } from '../services/NotificationService';

const DashboardClient: React.FC<{ user: User }> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [barbers, setBarbers] = useState<User[]>([]);
  const [profiles, setProfiles] = useState<BarberProfile[]>([]);
  const [isBooking, setIsBooking] = useState(false);
  
  // Modal de Cancelamento
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [appToCancel, setAppToCancel] = useState<string | null>(null);

  // States for editing observation
  const [editingObsId, setEditingObsId] = useState<string | null>(null);
  const [obsText, setObsText] = useState('');

  // Booking State
  const [selectedBarber, setSelectedBarber] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string>('');
  const [bookingObservation, setBookingObservation] = useState('');
  const [error, setError] = useState('');

  // Filters for History
  const [filterBarberId, setFilterBarberId] = useState<string>('');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  useEffect(() => {
    refreshData();
  }, [user.id]);

  const refreshData = () => {
    setAppointments(storage.getAppointments().filter(a => a.clientId === user.id));
    setBarbers(storage.getUsers().filter(u => u.role === UserRole.BARBER));
    setProfiles(storage.getProfiles());
  };

  useEffect(() => {
    if (selectedBarber && selectedDate) {
      calculateSlots();
    }
  }, [selectedBarber, selectedDate, selectedService]);

  const calculateSlots = () => {
    const profile = profiles.find(p => p.userId === selectedBarber);
    if (!profile) return;

    // Use a local date for day of week calculation to avoid timezone shifts
    const [year, month, day] = selectedDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();

    if (!profile.config.daysOfWeek.includes(dayOfWeek)) {
      setAvailableSlots([]);
      return;
    }

    const existingInDay = storage.getAppointments().filter(a => 
      a.barberId === selectedBarber && 
      a.startTime.startsWith(selectedDate) &&
      a.status !== AppointmentStatus.CANCELLED
    );

    if (existingInDay.length >= profile.config.dailyCap) {
      setAvailableSlots([]);
      return;
    }

    const slots: string[] = [];
    let current = new Date(`${selectedDate}T${profile.config.startHour}:00`);
    const end = new Date(`${selectedDate}T${profile.config.endHour}:00`);

    while (current < end) {
      const timeStr = current.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
      const isOccupied = existingInDay.some(a => {
        const aStart = new Date(a.startTime);
        return aStart.getTime() === current.getTime();
      });
      const isPause = profile.config.pauses.some(p => timeStr >= p.start && timeStr < p.end);
      
      if (!isOccupied && !isPause) {
        slots.push(timeStr);
      }
      current = new Date(current.getTime() + profile.config.slotDuration * 60000);
    }
    setAvailableSlots(slots);
  };

  const handleBooking = () => {
    if (!selectedBarber || !selectedDate || !selectedSlot || !selectedService) {
      setError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }
    const profile = profiles.find(p => p.userId === selectedBarber);
    const service = profile?.services.find(s => s.id === selectedService);
    const startTime = new Date(`${selectedDate}T${selectedSlot}:00`).toISOString();
    const endTime = new Date(new Date(startTime).getTime() + (service?.duration || 30) * 60000).toISOString();
    
    const conflict = storage.getAppointments().some(a => 
      a.barberId === selectedBarber && a.startTime === startTime && a.status !== AppointmentStatus.CANCELLED
    );
    
    if (conflict) {
      setError('Desculpe, este horário acabou de ser reservado. Escolha outro.');
      calculateSlots();
      return;
    }

    const newApp: Appointment = {
      id: Date.now().toString(),
      barberId: selectedBarber,
      clientId: user.id,
      clientName: user.nomeCompleto,
      clientPhone: user.telefone,
      serviceId: selectedService,
      startTime,
      endTime,
      status: AppointmentStatus.SCHEDULED,
      value: service?.price || 0,
      observation: bookingObservation.trim(),
      createdAt: new Date().toISOString()
    };
    
    storage.setAppointments([...storage.getAppointments(), newApp]);
    setIsBooking(false);
    resetBookingState();
    refreshData();
    alert('Agendamento realizado com sucesso!');
  };

  const resetBookingState = () => {
    setSelectedBarber('');
    setSelectedService('');
    setSelectedSlot('');
    setBookingObservation('');
    setError('');
  };

  const handleConfirmCancel = () => {
    if (!appToCancel) return;
    
    const all = storage.getAppointments();
    const app = all.find(a => a.id === appToCancel);
    
    if (app) {
      const updated = all.map(a => a.id === appToCancel ? { ...a, status: AppointmentStatus.CANCELLED } : a);
      storage.setAppointments(updated);
      
      // Notificar Barbeiro
      const timeStr = new Date(app.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const dateStr = new Date(app.startTime).toLocaleDateString('pt-BR');
      
      NotificationService.send(
        app.barberId,
        'Desistência de Cliente',
        `${user.nomeCompleto} cancelou o agendamento de ${dateStr} às ${timeStr}. O horário está disponível.`,
        'CANCELLATION'
      );
    }
    
    setAppToCancel(null);
    setShowCancelModal(false);
    refreshData();
  };

  const saveObservation = (id: string) => {
    const all = storage.getAppointments();
    const updated = all.map(a => a.id === id ? { ...a, observation: obsText.trim() } : a);
    storage.setAppointments(updated);
    setEditingObsId(null);
    setObsText('');
    refreshData();
  };

  const upcoming = appointments
    .filter(a => a.status === AppointmentStatus.SCHEDULED && new Date(a.startTime) >= new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const history = appointments
    .filter(a => {
      const isPastOrNonScheduled = a.status !== AppointmentStatus.SCHEDULED || new Date(a.startTime) < new Date();
      const matchesBarber = filterBarberId ? a.barberId === filterBarberId : true;
      const appDate = a.startTime.split('T')[0];
      const matchesStart = filterStartDate ? appDate >= filterStartDate : true;
      const matchesEnd = filterEndDate ? appDate <= filterEndDate : true;
      const matchesStatus = filterStatus ? a.status === filterStatus : true;
      return isPastOrNonScheduled && matchesBarber && matchesStart && matchesEnd && matchesStatus;
    })
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-2">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Olá, {user.nomeCompleto.split(' ')[0]}!</h1>
          <p className="text-slate-500 text-sm font-medium">Gerencie seu estilo e horários aqui.</p>
        </div>
        <button 
          onClick={() => { resetBookingState(); setIsBooking(true); }}
          className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-3 rounded-xl font-black shadow-lg shadow-amber-500/10 transition-all active:scale-95 flex items-center gap-2 w-full sm:w-auto justify-center text-sm"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Agendar Corte
        </button>
      </header>

      {/* Tabs System */}
      <div className="space-y-4">
        <div className="flex border-b border-slate-200">
          <button 
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-3 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === 'upcoming' ? 'text-slate-900' : 'text-slate-400'}`}
          >
            Próximos
            {activeTab === 'upcoming' && <div className="absolute bottom-0 left-0 w-full h-1 bg-amber-500 rounded-t-full"></div>}
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-4 py-3 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === 'history' ? 'text-slate-900' : 'text-slate-400'}`}
          >
            Histórico
            {activeTab === 'history' && <div className="absolute bottom-0 left-0 w-full h-1 bg-amber-500 rounded-t-full"></div>}
          </button>
        </div>

        <div className="animate-in fade-in duration-300">
          {activeTab === 'upcoming' ? (
            <section className="space-y-4">
              {upcoming.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
                  <p className="text-slate-400 font-bold text-sm">Você não possui agendamentos marcados.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcoming.map(app => {
                    const barber = barbers.find(b => b.id === app.barberId);
                    const profile = profiles.find(p => p.userId === app.barberId);
                    const service = profile?.services.find(s => s.id === app.serviceId);
                    return (
                      <div key={app.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Confirmado</p>
                            <h3 className="text-base font-black text-slate-900">{barber?.nomeCompleto}</h3>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-black text-slate-900">{new Date(app.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                            <p className="text-[10px] font-bold text-slate-400">{new Date(app.startTime).toLocaleDateString('pt-BR')}</p>
                          </div>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-600">{service?.name || 'Serviço'}</span>
                          <span className="text-xs font-black text-slate-900">R$ {app.value.toFixed(2)}</span>
                        </div>
                        <button 
                          onClick={() => { setAppToCancel(app.id); setShowCancelModal(true); }}
                          className="w-full py-2.5 text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
                        >
                          Cancelar Horário
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 font-black text-slate-400 uppercase tracking-widest">Profissional</th>
                      <th className="px-6 py-4 font-black text-slate-400 uppercase tracking-widest">Data</th>
                      <th className="px-6 py-4 font-black text-slate-400 uppercase tracking-widest">Serviço</th>
                      <th className="px-6 py-4 font-black text-slate-400 uppercase tracking-widest">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {history.map(app => {
                      const barber = barbers.find(b => b.id === app.barberId);
                      return (
                        <tr key={app.id}>
                          <td className="px-6 py-4 text-slate-900 font-bold">{barber?.nomeCompleto}</td>
                          <td className="px-6 py-4 text-slate-500">{new Date(app.startTime).toLocaleDateString('pt-BR')}</td>
                          <td className="px-6 py-4 text-slate-500">R$ {app.value.toFixed(2)}</td>
                          <td className="px-6 py-4 uppercase text-[10px] font-black">{app.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Confirmation Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-900">Cancelar Agendamento?</h3>
              <p className="text-slate-500 font-medium leading-relaxed text-sm">Esta ação liberará o horário para outros clientes e não pode ser desfeita.</p>
            </div>
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleConfirmCancel} 
                className="w-full bg-red-500 hover:bg-red-600 text-white py-4 rounded-2xl font-black text-base transition shadow-xl active:scale-95"
              >
                Sim, Cancelar
              </button>
              <button 
                onClick={() => { setShowCancelModal(false); setAppToCancel(null); }} 
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-500 py-3 rounded-2xl font-bold transition text-sm"
              >
                Manter Agendamento
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {isBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black">Agendar Atendimento</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Reserva rápida BarberFlow</p>
              </div>
              <button onClick={() => setIsBooking(false)} className="p-2 hover:bg-slate-800 rounded-xl transition">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
              {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-[10px] font-black border border-red-100 uppercase text-center">{error}</div>}
              
              {/* 1. SELEÇÃO DO PROFISSIONAL (SELECT) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">1. Escolha o Profissional</label>
                <select 
                  value={selectedBarber} 
                  onChange={e => { setSelectedBarber(e.target.value); setSelectedService(''); setSelectedSlot(''); }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                >
                  <option value="">Selecione um barbeiro...</option>
                  {barbers.map(b => (
                    <option key={b.id} value={b.id}>{b.nomeCompleto}</option>
                  ))}
                </select>
              </div>

              {/* 2. SERVIÇO */}
              {selectedBarber && (
                <div className="space-y-1.5 animate-in slide-in-from-top-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">2. Qual o Serviço?</label>
                  <select 
                    value={selectedService} 
                    onChange={e => { setSelectedService(e.target.value); setSelectedSlot(''); }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition"
                  >
                    <option value="">Selecione o serviço...</option>
                    {profiles.find(p => p.userId === selectedBarber)?.services.map(s => (
                      <option key={s.id} value={s.id}>{s.name} - R$ {s.price.toFixed(0)}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* 3. DATA E HORA */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">3. Data</label>
                  <input 
                    type="date" 
                    min={new Date().toISOString().split('T')[0]} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold outline-none" 
                    value={selectedDate} 
                    onChange={e => { setSelectedDate(e.target.value); setSelectedSlot(''); }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">4. Horário</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold outline-none" 
                    value={selectedSlot} 
                    onChange={e => setSelectedSlot(e.target.value)} 
                    disabled={!selectedBarber || availableSlots.length === 0}
                  >
                    <option value="">{availableSlots.length === 0 ? 'Indisponível' : 'Escolha...'}</option>
                    {availableSlots.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* 4. PREFERÊNCIAS */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">5. Alguma Preferência?</label>
                <textarea 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none resize-none" 
                  placeholder="Ex: Barba desenhada, risquinho..." 
                  rows={2} 
                  value={bookingObservation} 
                  onChange={e => setBookingObservation(e.target.value)} 
                />
              </div>

              <div className="pt-2">
                <button 
                  onClick={handleBooking} 
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-xl font-black text-base shadow-xl transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none" 
                  disabled={!selectedSlot || !selectedService}
                >
                  Confirmar Agendamento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardClient;
