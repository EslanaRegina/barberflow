
export enum UserRole {
  BARBER = 'BARBEIRO',
  CLIENT = 'CLIENTE'
}

export enum AppointmentStatus {
  SCHEDULED = 'AGENDADO',
  COMPLETED = 'CONCLUIDO',
  CANCELLED = 'CANCELADO'
}

export interface User {
  id: string;
  role: UserRole;
  nomeCompleto: string;
  telefone: string;
  dataNascimento?: string;
  email: string;
  senha?: string;
  ownerId?: string;
  isOwner?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'CONFIRMATION' | 'REMINDER' | 'CANCELLATION' | 'SYSTEM';
  read: boolean;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  barberId: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  createdAt: string;
}

export interface BarberConfig {
  daysOfWeek: number[]; // 0-6 (Sun-Sat)
  startHour: string; // "09:00"
  endHour: string; // "18:00"
  slotDuration: number; // minutes
  dailyCap: number;
  pauses: { start: string; end: string }[];
}

export interface BarberService {
  id: string;
  name: string;
  price: number;
  duration: number; // minutes
}

export interface BarberProfile {
  userId: string;
  bio?: string;
  config: BarberConfig;
  services: BarberService[];
}

export interface Appointment {
  id: string;
  barberId: string;
  clientId?: string; // Optional for guests
  clientName?: string; // For guest checkout
  clientPhone?: string; // For guest checkout
  serviceId: string;
  startTime: string; // ISO String
  endTime: string; // ISO String
  status: AppointmentStatus;
  value: number;
  observation?: string;
  createdAt: string;
  reminderSent?: boolean;
}
