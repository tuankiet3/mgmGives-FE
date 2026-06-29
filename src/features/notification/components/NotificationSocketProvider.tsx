import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useNotificationSocket } from '@/features/notification/hooks/useNotificationSocket';
import type { NotificationPayload } from '@/features/notification/types/types';

interface NotificationSocketProviderProps {
  children: ReactNode;
}

export function NotificationSocketProvider({ children }: NotificationSocketProviderProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useNotificationSocket((notification) => {
    showNotificationToast(notification, navigate);

    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  });

  return <>{children}</>;
}

function showNotificationToast(
  notification: NotificationPayload,
  navigate: (path: string) => void,
) {
  toast(notification.title, {
    description: notification.message,
    action: notification.linkUrl
      ? {
          label: 'View',
          onClick: () => navigate(notification.linkUrl as string),
        }
      : undefined,
  });
}
