import { ID, ISODate } from './common';

export interface AppNotification {
  id: ID; userId: ID; type: string; titleKey: string; bodyParams: Record<string, string | number>;
  entityType: string; entityId: ID; createdAt: ISODate; read: boolean;
}

/** A phone registered for server push. */
export interface PushDevice { id: ID; userId: ID; token: string; platform: 'android' | 'ios'; registeredAt?: ISODate }
