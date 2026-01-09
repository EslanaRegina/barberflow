
import { User, BarberProfile, Appointment, UserRole, AppointmentStatus, AppNotification, WaitlistEntry } from '../types';

const USERS_KEY = 'bf_users';
const PROFILES_KEY = 'bf_profiles';
const APPOINTMENTS_KEY = 'bf_appointments';
const NOTIFICATIONS_KEY = 'bf_notifications';
const WAITLIST_KEY = 'bf_waitlist';

export const storage = {
  getUsers: (): User[] => JSON.parse(localStorage.getItem(USERS_KEY) || '[]'),
  setUsers: (users: User[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users)),
  
  getProfiles: (): BarberProfile[] => JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]'),
  setProfiles: (profiles: BarberProfile[]) => localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)),
  
  getAppointments: (): Appointment[] => JSON.parse(localStorage.getItem(APPOINTMENTS_KEY) || '[]'),
  setAppointments: (apps: Appointment[]) => localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(apps)),

  getNotifications: (): AppNotification[] => JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]'),
  setNotifications: (notifs: AppNotification[]) => localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifs)),

  getWaitlist: (): WaitlistEntry[] => JSON.parse(localStorage.getItem(WAITLIST_KEY) || '[]'),
  setWaitlist: (list: WaitlistEntry[]) => localStorage.setItem(WAITLIST_KEY, JSON.stringify(list)),

  init: () => {
    if (!localStorage.getItem(USERS_KEY)) {
      const initialUsers: User[] = [
        {
          id: 'admin-barber',
          role: UserRole.BARBER,
          nomeCompleto: 'Mestre da Tesoura',
          email: 'barber@test.com',
          senha: '123',
          telefone: '(82) 99999-9999',
          isOwner: true
        },
        {
          id: 'test-client',
          role: UserRole.CLIENT,
          nomeCompleto: 'João Silva',
          email: 'client@test.com',
          senha: '123',
          telefone: '(82) 98888-8888',
          dataNascimento: '1995-05-15'
        }
      ];
      storage.setUsers(initialUsers);
      
      const initialProfile: BarberProfile = {
        userId: 'admin-barber',
        config: {
          daysOfWeek: [1, 2, 3, 4, 5, 6],
          startHour: '08:00',
          endHour: '19:00',
          slotDuration: 30,
          dailyCap: 15,
          pauses: [{ start: '12:00', end: '13:00' }]
        },
        services: [
          { id: 's1', name: 'Corte Social', price: 35, duration: 30 },
          { id: 's2', name: 'Barba Completa', price: 25, duration: 30 },
          { id: 's3', name: 'Combo Corte + Barba', price: 50, duration: 60 }
        ]
      };
      storage.setProfiles([initialProfile]);
    }
  }
};
