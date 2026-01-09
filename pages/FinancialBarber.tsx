
import React, { useState, useEffect, useMemo } from 'react';
import { storage } from '../services/storage';
import { User, Appointment, AppointmentStatus } from '../types';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';

interface FinancialBarberProps {
  user: User;
}

const FinancialBarber: React.FC<FinancialBarberProps> = ({ user }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [statsType, setStatsType] = useState<AppointmentStatus>(AppointmentStatus.COMPLETED);
  
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    setAppointments(storage.getAppointments().filter(a => a.barberId === user.id));
  }, [user.id]);

  const chartData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayKey = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      dataMap[dayKey] = 0;
    }

    appointments
      .filter(a => {
        const appDate = new Date(a.startTime);
        return a.status === statsType && 
               appDate >= startDate && 
               appDate <= new Date(dateRange.end + 'T23:59:59');
      })
      .forEach(a => {
        const dayKey = new Date(a.startTime).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        dataMap[dayKey] = (dataMap[dayKey] || 0) + a.value;
      });

    return Object.entries(dataMap).map(([name, value]) => ({ name, value }));
  }, [appointments, statsType, dateRange]);

  // Função para calcular ganhos CONCLUÍDOS independente do filtro do gráfico
  const getFixedEarning = (period: 'day' | 'month' | 'year') => {
    const now = new Date();
    return appointments
      .filter(a => {
        if (a.status !== AppointmentStatus.COMPLETED) return false;
        const date = new Date(a.startTime);
        if (period === 'day') return date.toDateString() === now.toDateString();
        if (period === 'month') return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        if (period === 'year') return date.getFullYear() === now.getFullYear();
        return false;
      })
      .reduce((sum, a) => sum + a.value, 0);
  };

  const exportToCSV = () => {
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end + 'T23:59:59');

    const filtered = appointments.filter(a => {
      const appDate = new Date(a.startTime);
      return a.status === statsType && 
             appDate >= startDate && 
             appDate <= endDate;
    });

    if (filtered.length === 0) {
      alert('Nenhum dado encontrado para exportar com os filtros atuais.');
      return;
    }

    const headers = ['Data', 'Cliente', 'Servico', 'Valor', 'Status'];
    const users = storage.getUsers();
    const profiles = storage.getProfiles();
    const myProfile = profiles.find(p => p.userId === user.id);

    const rows = filtered.map(a => {
      const client = a.clientId ? users.find(u => u.id === a.clientId) : null;
      const clientName = client ? client.nomeCompleto : (a.clientName || 'Visitante');
      const service = myProfile?.services.find(s => s.id === a.serviceId);
      const date = new Date(a.startTime).toLocaleString('pt-BR');
      
      return [
        `"${date}"`,
        `"${clientName}"`,
        `"${service?.name || 'Serviço'}"`,
        `"${a.value.toFixed(2)}"`,
        `"${a.status}"`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `financeiro_barberflow_${dateRange.start}_a_${dateRange.end}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Painel Financeiro</h1>
          <p className="text-slate-500 font-medium">Controle seu faturamento e desempenho.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => setStatsType(AppointmentStatus.COMPLETED)}
              className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${statsType === AppointmentStatus.COMPLETED ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
            >
              Concluídos
            </button>
            <button 
              onClick={() => setStatsType(AppointmentStatus.SCHEDULED)}
              className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${statsType === AppointmentStatus.SCHEDULED ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
            >
              Agendados
            </button>
          </div>
          <button 
            onClick={exportToCSV}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-md active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Exportar CSV
          </button>
        </div>
      </header>

      {/* SEÇÃO: RESUMO DE GANHOS REAIS (FIXO) */}
      <section className="space-y-4">
        <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Faturamento Real (Concluídos)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Ganhos de Hoje', val: getFixedEarning('day'), icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            ), color: 'bg-amber-500' },
            { label: 'Ganhos do Mês', val: getFixedEarning('month'), icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            ), color: 'bg-indigo-600' },
            { label: 'Ganhos do Ano', val: getFixedEarning('year'), icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            ), color: 'bg-slate-900' }
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group transition-all hover:shadow-md">
              <div className="flex justify-between items-start mb-4">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{stat.label}</p>
                <div className={`w-10 h-10 ${stat.color} text-white rounded-2xl flex items-center justify-center shadow-lg shadow-black/5`}>
                  {stat.icon}
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-sm font-black text-slate-400">R$</span>
                <span className="text-3xl font-black text-slate-900 tracking-tight">{stat.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-slate-50 rounded-full opacity-50 group-hover:scale-110 transition-transform"></div>
            </div>
          ))}
        </div>
      </section>

      {/* SEÇÃO: GRÁFICO E ANÁLISE FILTRADA */}
      <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center shadow-sm">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Análise de Desempenho</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Total no Período: R$ {chartData.reduce((s, d) => s + d.value, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl">
            <input 
              type="date" 
              className="text-xs font-bold bg-transparent border-none rounded-lg p-1 outline-none"
              value={dateRange.start}
              onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            />
            <span className="text-slate-300 text-[10px] font-black uppercase">até</span>
            <input 
              type="date" 
              className="text-xs font-bold bg-transparent border-none rounded-lg p-1 outline-none"
              value={dateRange.end}
              onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            />
          </div>
        </div>

        <div className="h-[350px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={statsType === AppointmentStatus.COMPLETED ? '#4f46e5' : '#f59e0b'} stopOpacity={0.2}/>
                  <stop offset="95%" stopColor={statsType === AppointmentStatus.COMPLETED ? '#4f46e5' : '#f59e0b'} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} tickFormatter={(val) => `R$${val}`} />
              <Tooltip 
                contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                itemStyle={{ fontWeight: 900, color: '#1e293b' }}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke={statsType === AppointmentStatus.COMPLETED ? '#4f46e5' : '#f59e0b'} 
                strokeWidth={4} 
                fillOpacity={1} 
                fill="url(#colorValue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default FinancialBarber;
