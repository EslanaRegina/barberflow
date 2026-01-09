
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, BarberProfile, UserRole, Appointment, AppointmentStatus, BarberService } from '../types';
import { NotificationService } from '../services/NotificationService';

interface HomeProps {
  user: User | null;
}

const Home: React.FC<HomeProps> = ({ user }) => {
  const [barbers, setBarbers] = useState<User[]>([]);
  const [profiles, setProfiles] = useState<BarberProfile[]>([]);
  
  // Booking State
  const [step, setStep] = useState(1);
  const [selectedBarber, setSelectedBarber] = useState<string>('');
  const [selectedService, setSelectedService] = useState<BarberService | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [guestInfo, setGuestInfo] = useState({ name: '', phone: '' });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [error, setError] = useState('');
  
  // Calendar Navigation State
  const [viewDate, setViewDate] = useState(new Date());
  
  // Final Confirmation State
  const [lastAppointment, setLastAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    setBarbers(storage.getUsers().filter(u => u.role === UserRole.BARBER));
    setProfiles(storage.getProfiles());
  }, []);

  useEffect(() => {
    if (selectedBarber && selectedDate) {
      calculateSlots();
    }
  }, [selectedBarber, selectedDate, step]);

  const calculateSlots = () => {
    const profile = profiles.find(p => p.userId === selectedBarber);
    if (!profile) return;

    const dateObj = new Date(selectedDate + 'T12:00:00'); 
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

  const resetBooking = () => {
    setStep(1);
    setSelectedBarber('');
    setSelectedService(null);
    setSelectedSlot('');
    setGuestInfo({ name: '', phone: '' });
    setLastAppointment(null);
    setError('');
  };

  const finalizeBooking = () => {
    if (!user && (!guestInfo.name || !guestInfo.phone)) {
      setError('Por favor, informe seu nome e telefone para contato.');
      return;
    }

    const startTime = new Date(`${selectedDate}T${selectedSlot}:00`).toISOString();
    const endTime = new Date(new Date(startTime).getTime() + (selectedService?.duration || 30) * 60000).toISOString();

    const conflict = storage.getAppointments().some(a => 
      a.barberId === selectedBarber && a.startTime === startTime && a.status !== AppointmentStatus.CANCELLED
    );

    if (conflict) {
      setError('Desculpe, este horário foi reservado agora mesmo por outra pessoa. Por favor, escolha outro horário.');
      setStep(3);
      calculateSlots();
      return;
    }

    const newApp: Appointment = {
      id: Date.now().toString(),
      barberId: selectedBarber,
      clientId: user?.id,
      clientName: user ? user.nomeCompleto : guestInfo.name,
      clientPhone: user ? user.telefone : guestInfo.phone,
      serviceId: selectedService!.id,
      startTime,
      endTime,
      status: AppointmentStatus.SCHEDULED,
      value: selectedService!.price,
      createdAt: new Date().toISOString()
    };

    const currentApps = storage.getAppointments();
    storage.setAppointments([...currentApps, newApp]);
    setLastAppointment(newApp);

    // Enviar notificações In-App e simular e-mail
    const barber = barbers.find(b => b.id === selectedBarber);
    const timeFormatted = new Date(startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateFormatted = new Date(startTime).toLocaleDateString('pt-BR');

    if (user) {
      NotificationService.send(
        user.id,
        'Agendamento Confirmado',
        `Seu horário com ${barber?.nomeCompleto} para ${dateFormatted} às ${timeFormatted} foi reservado.`,
        'CONFIRMATION'
      );
    }

    NotificationService.send(
      selectedBarber,
      'Novo Agendamento',
      `${user?.nomeCompleto || guestInfo.name} agendou ${selectedService?.name} para ${dateFormatted} às ${timeFormatted}.`,
      'CONFIRMATION'
    );

    setStep(5);
  };

  const barber = barbers.find(b => b.id === selectedBarber);
  const profile = profiles.find(p => p.userId === selectedBarber);

  const renderCalendar = () => {
    if (!profile) return null;
    
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dateObj = new Date(year, month, d);
      const dayOfWeek = dateObj.getDay();
      const isWorkDay = profile.config.daysOfWeek.includes(dayOfWeek);
      const isPast = dateObj < new Date(new Date().setHours(0,0,0,0));
      const isSelected = selectedDate === dateStr;

      days.push(
        <button
          key={d}
          disabled={!isWorkDay || isPast}
          onClick={() => setSelectedDate(dateStr)}
          className={`aspect-square flex items-center justify-center rounded-lg text-xs font-bold transition-all
            ${!isWorkDay || isPast ? 'text-slate-200 cursor-not-allowed' : 'hover:bg-amber-100 text-slate-700'}
            ${isSelected ? 'bg-amber-500 text-slate-900 shadow-md scale-105 z-10' : ''}
            ${isWorkDay && !isPast && !isSelected ? 'bg-white border border-slate-100' : ''}
          `}
        >
          {d}
        </button>
      );
    }

    return days;
  };

  const changeMonth = (offset: number) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  if (step === 5 && lastAppointment) {
    return (
      <div className="max-w-lg mx-auto py-8 px-4 animate-in fade-in zoom-in duration-500">
        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden text-center">
          <div className="bg-amber-500 py-8 flex flex-col items-center">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg mb-4">
              <svg className="w-8 h-8 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-black text-slate-900 px-4">Agendamento Confirmado!</h2>
            <p className="text-sm font-bold text-slate-800 opacity-80 mt-1">E-mail e SMS enviados com sucesso.</p>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Profissional</p>
                <p className="text-sm font-bold text-slate-900">{barber?.nomeCompleto}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Serviço</p>
                <p className="text-sm font-bold text-slate-900">{selectedService?.name}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Data</p>
                <p className="text-sm font-bold text-slate-900">
                  {new Date(selectedDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Horário</p>
                <p className="text-xl font-black text-amber-600">{selectedSlot}</p>
              </div>
            </div>
            <div className="pt-4">
              <button onClick={resetBooking} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-xl font-bold text-base transition shadow-lg active:scale-95">Voltar ao Início</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 px-4">
      <header className="text-center space-y-2">
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 leading-tight">
          Agende na <span className="text-amber-500">BarberFlow</span>
        </h1>
        <p className="text-slate-500 text-sm md:text-base max-w-lg mx-auto">Escolha o profissional e horário ideal para o seu estilo.</p>
      </header>

      <div className="bg-white rounded-[1.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="flex h-1.5 bg-slate-100">
          <div className={`transition-all duration-700 ease-out bg-amber-500 ${step === 1 ? 'w-1/4' : step === 2 ? 'w-2/4' : step === 3 ? 'w-3/4' : 'w-full'}`}></div>
        </div>

        <div className="p-5 md:p-8">
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-wider">1. Escolha seu Barbeiro</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {barbers.map(b => (
                  <button key={b.id} onClick={() => { setSelectedBarber(b.id); setStep(2); }} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:border-amber-400 hover:bg-amber-50/30 transition-all text-left group shadow-sm">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex-shrink-0 flex items-center justify-center font-black text-lg text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-600 transition-colors">{b.nomeCompleto.charAt(0)}</div>
                    <div>
                      <p className="font-bold text-slate-900">{b.nomeCompleto}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Disponível agora</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3">
                <button onClick={() => setStep(1)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-wider">2. Escolha o Serviço</h2>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {profile?.services.map(s => (
                  <button key={s.id} onClick={() => { setSelectedService(s); setStep(3); }} className="flex items-center justify-between p-5 rounded-2xl border border-slate-100 hover:border-amber-400 hover:bg-amber-50/30 transition-all text-left shadow-sm">
                    <div><p className="font-bold text-slate-900">{s.name}</p><p className="text-xs text-slate-400 font-medium">{s.duration} min</p></div>
                    <p className="text-lg font-black text-amber-600">R$ {s.price.toFixed(2)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3">
                <button onClick={() => setStep(2)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-wider">3. Data e Horário</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* CALENDAR */}
                <div className="space-y-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-inner">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-slate-900 capitalize">
                        {viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                      </h3>
                      <div className="flex gap-1">
                        <button onClick={() => changeMonth(-1)} className="p-1.5 bg-white rounded-lg shadow-sm hover:text-amber-600 transition"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                        <button onClick={() => changeMonth(1)} className="p-1.5 bg-white rounded-lg shadow-sm hover:text-amber-600 transition"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-7 gap-1 text-center mb-2">
                      {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => (
                        <div key={d} className="text-[10px] font-black text-slate-300 uppercase">{d}</div>
                      ))}
                    </div>
                    
                    <div className="grid grid-cols-7 gap-1">
                      {renderCalendar()}
                    </div>
                  </div>
                </div>

                {/* SLOTS */}
                <div className="flex flex-col">
                  <div className="mb-4">
                    <h4 className="font-bold text-slate-900 text-sm">Disponíveis</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{new Date(selectedDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</p>
                  </div>
                  
                  {availableSlots.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50 border-2 border-dashed border-slate-100 rounded-2xl text-center">
                      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Sem horários livres</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {availableSlots.map(s => (
                        <button
                          key={s}
                          onClick={() => { setSelectedSlot(s); setStep(4); }}
                          className={`py-3 rounded-xl text-sm font-bold transition-all border
                            ${selectedSlot === s ? 'bg-amber-500 text-slate-900 border-amber-500 shadow-md' : 'bg-white border-slate-100 hover:border-amber-400 text-slate-700'}
                          `}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-3">
                <button onClick={() => setStep(3)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg transition"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-wider">4. Confirmar Reserva</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo do Pedido</p>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center"><span className="text-xs text-slate-500 font-bold">Barbeiro</span><span className="text-xs font-bold text-slate-900">{barber?.nomeCompleto}</span></div>
                    <div className="flex justify-between items-center"><span className="text-xs text-slate-500 font-bold">Serviço</span><span className="text-xs font-bold text-slate-900">{selectedService?.name}</span></div>
                    <div className="flex justify-between items-center"><span className="text-xs text-slate-500 font-bold">Horário</span><span className="text-base font-black text-amber-600">{selectedSlot}</span></div>
                    <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 font-black uppercase">Total</span>
                      <span className="text-xl font-black text-slate-900">R$ {selectedService?.price.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  {user ? (
                    <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100 flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">{user.nomeCompleto.charAt(0)}</div>
                      <p className="text-xs text-blue-900 font-bold">Agendando para {user.nomeCompleto}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <input type="text" placeholder="Seu Nome Completo" className="w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm font-medium outline-none transition-all" value={guestInfo.name} onChange={e => setGuestInfo({...guestInfo, name: e.target.value})} />
                      <input type="tel" placeholder="Seu WhatsApp" className="w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm font-medium outline-none transition-all" value={guestInfo.phone} onChange={e => setGuestInfo({...guestInfo, phone: e.target.value})} />
                    </div>
                  )}
                  {error && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-[11px] font-bold border border-red-100">{error}</div>}
                  <button onClick={finalizeBooking} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-xl font-bold text-base shadow-lg transition-all active:scale-95">Confirmar Agendamento</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
