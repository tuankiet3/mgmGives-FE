export type NotificationType =
  | 'DONATION_CONFIRMED'
  | 'CAMPAIGN_DONATION_CONFIRMED'
  | 'CAMPAIGN_DONATION_SUMMARY'
  | 'CAMPAIGN_MILESTONE_REACHED'
  | 'CAMPAIGN_WHALE_DONATION';

export interface NotificationPayload {
  notificationId: number;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
}
