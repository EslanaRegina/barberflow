
import React, { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { User, UserRole, BarberProfile } from '../types';

const Register: React.FC = () => {
  const [role, setRole] = useState<UserRole>(UserRole.CLIENT);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    telefone: '',
    dataNascimento: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1]);
    const roleParam = params.get('role');
    if (roleParam === UserRole.BARBER) setRole(UserRole.BARBER);
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    // Nome validation
    if (formData.nome.trim().length < 3) {
      newErrors.nome = 'Nome deve ter pelo menos 3 caracteres.';
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Insira um e-mail válido.';
    }

    // Telefone validation (Brazilian format expected: (XX) 9XXXX-XXXX or similar)
    // Basic check: at least 10 digits
    const phoneDigits = formData.telefone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      newErrors.telefone = 'Telefone deve ter entre 10 e 11 dígitos.';
    }

    // Data de Nascimento validation
    if (role === UserRole.CLIENT) {
      if (!formData.dataNascimento) {
        newErrors.dataNascimento = 'Data de nascimento é obrigatória.';
      } else {
        const birthDate = new Date(formData.dataNascimento);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }

        if (birthDate > today) {
          newErrors.dataNascimento = 'Data de nascimento não pode ser no futuro.';
        } else if (age < 12) {
          newErrors.dataNascimento = 'Você deve ter pelo menos 12 anos.';
        }
      }
    }

    // Senha validation
    if (formData.senha.length < 6) {
      newErrors.senha = 'A senha deve ter pelo menos 6 caracteres.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    const id = Date.now().toString();
    const newUser: User = {
      id,
      role,
      nomeCompleto: formData.nome,
      email: formData.email,
      senha: formData.senha,
      telefone: formData.telefone,
      dataNascimento: role === UserRole.CLIENT ? formData.dataNascimento : undefined
    };

    const users = storage.getUsers();
    if (users.find(u => u.email === formData.email)) {
      setErrors({ email: 'Este e-mail já está cadastrado.' });
      return;
    }

    storage.setUsers([...users, newUser]);

    if (role === UserRole.BARBER) {
      const profiles = storage.getProfiles();
      const newProfile: BarberProfile = {
        userId: id,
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
      storage.setProfiles([...profiles, newProfile]);
    }

    setSuccess(true);
    setTimeout(() => window.location.hash = '#/login', 2000);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length <= 11) {
      // Basic Mask (XX) XXXXX-XXXX
      if (value.length > 10) {
        value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
      } else if (value.length > 5) {
        value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
      } else if (value.length > 2) {
        value = value.replace(/^(\d{2})(\d{0,5}).*/, '($1) $2');
      } else if (value.length > 0) {
        value = value.replace(/^(\d{0,2}).*/, '($1');
      }
      setFormData({ ...formData, telefone: value });
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Cadastro realizado!</h2>
        <p className="text-slate-500 font-medium">Redirecionando para o login...</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-8 px-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black text-slate-900 leading-tight">Criar Nova Conta</h1>
          <p className="text-slate-500 text-sm font-medium">Escolha seu perfil e preencha os dados abaixo.</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button 
            type="button"
            onClick={() => { setRole(UserRole.CLIENT); setErrors({}); }}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition ${role === UserRole.CLIENT ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
          >
            Sou Cliente
          </button>
          <button 
            type="button"
            onClick={() => { setRole(UserRole.BARBER); setErrors({}); }}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition ${role === UserRole.BARBER ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
          >
            Sou Barbeiro
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Nome Completo *</label>
            <input 
              type="text" 
              className={`w-full bg-slate-50 border ${errors.nome ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'} rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition`}
              value={formData.nome}
              onChange={e => setFormData({...formData, nome: e.target.value})}
            />
            {errors.nome && <p className="text-[10px] text-red-500 font-black mt-1 ml-1 uppercase">{errors.nome}</p>}
          </div>
          
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">E-mail *</label>
            <input 
              type="email"
              className={`w-full bg-slate-50 border ${errors.email ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'} rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition`}
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              placeholder="exemplo@email.com"
            />
            {errors.email && <p className="text-[10px] text-red-500 font-black mt-1 ml-1 uppercase">{errors.email}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Telefone *</label>
              <input 
                type="tel"
                placeholder="(82) 99999-9999"
                className={`w-full bg-slate-50 border ${errors.telefone ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'} rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition`}
                value={formData.telefone}
                onChange={handlePhoneChange}
              />
              {errors.telefone && <p className="text-[10px] text-red-500 font-black mt-1 ml-1 uppercase">{errors.telefone}</p>}
            </div>
            {role === UserRole.CLIENT && (
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Nascimento *</label>
                <input 
                  type="date"
                  className={`w-full bg-slate-50 border ${errors.dataNascimento ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'} rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition`}
                  value={formData.dataNascimento}
                  onChange={e => setFormData({...formData, dataNascimento: e.target.value})}
                />
                {errors.dataNascimento && <p className="text-[10px] text-red-500 font-black mt-1 ml-1 uppercase">{errors.dataNascimento}</p>}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Crie uma Senha *</label>
            <input 
              type="password"
              className={`w-full bg-slate-50 border ${errors.senha ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'} rounded-xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition`}
              value={formData.senha}
              onChange={e => setFormData({...formData, senha: e.target.value})}
              placeholder="Min. 6 caracteres"
            />
            {errors.senha && <p className="text-[10px] text-red-500 font-black mt-1 ml-1 uppercase">{errors.senha}</p>}
          </div>

          <button 
            type="submit"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-2xl font-black text-base shadow-xl transition-all active:scale-95 mt-2"
          >
            Cadastrar Agora
          </button>
        </form>

        <div className="text-center text-sm">
          <span className="text-slate-500 font-medium">Já tem uma conta? </span>
          <button 
            onClick={() => window.location.hash = '#/login'}
            className="text-amber-600 font-black hover:underline"
          >
            Fazer Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default Register;
