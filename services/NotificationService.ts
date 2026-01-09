
import { storage } from './storage';
import { AppNotification, User, Appointment, AppointmentStatus } from '../types';

export const NotificationService = {
  send: (userId: string, title: string, message: string, type: AppNotification['type']) => {
    const notifs = storage.getNotifications();
    const newNotif: AppNotification = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      userId,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString()
    };
    storage.setNotifications([newNotif, ...notifs]);

    // Browser native notification if permitted
    if (Notification.permission === 'granted') {
      new Notification(title, { body: message });
    }
  },

  checkReminders: (currentUser: User) => {
    const apps = storage.getAppointments();
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const updatedApps = apps.map(app => {
      const appDate = new Date(app.startTime);
      // If it's in the next 24h, still scheduled, not reminded yet, and involves current user
      if (
        app.status === AppointmentStatus.SCHEDULED &&
        !app.reminderSent &&
        appDate > now &&
        appDate <= tomorrow &&
        (app.clientId === currentUser.id || app.barberId === currentUser.id)
      ) {
        const timeStr = appDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const dateStr = appDate.toLocaleDateString('pt-BR');
        
        NotificationService.send(
          currentUser.id,
          'Lembrete de Agendamento',
          `Você tem um atendimento amanhã (${dateStr}) às ${timeStr}.`,
          'REMINDER'
        );

        return { ...app, reminderSent: true };
      }
      return app;
    });

    storage.setAppointments(updatedApps);
  },

  requestPermission: async () => {
    if ('Notification' in window && Notification.permission !== 'denied') {
      await Notification.requestPermission();
    }
  }
};
