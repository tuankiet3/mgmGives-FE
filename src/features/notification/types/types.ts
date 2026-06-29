export type NotificationType = 'type';

export interface NotificationPayload {
  notificationId: number;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
}
