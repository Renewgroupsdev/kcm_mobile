import { NotificationView } from '@/domain/models/views';

export interface NotificationRepository {
  list(): Promise<NotificationView[]>;
  markRead(id: string): Promise<NotificationView>;
  markAllRead(): Promise<{ updated: number }>;
  remove(id: string): Promise<{ id: string }>;
  /** Registers this phone for server push (token from FCM / APNs). */
  registerDevice(input: { token: string; platform: 'android' | 'ios' }): Promise<{ id: string }>;
}
