import { Client } from '@stomp/stompjs';
import { useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';
import { toast } from 'sonner';

// biome-ignore lint/suspicious/noExplicitAny: WebSocket message data can be any payload structure
export function useWebSocket(userId: number | undefined, onMessageReceived?: (data: any) => void) {
  const stompClientRef = useRef<Client | null>(null);

  useEffect(() => {
    if (!userId) return;

    const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
    const socketUrl = apiBaseUrl.replace('/api', '/ws');

    // Create STOMP Client over SockJS
    const stompClient = new Client({
      webSocketFactory: () => new SockJS(socketUrl),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log('Connected to WebSocket server');
        stompClient.subscribe(`/topic/donations/${userId}`, (message) => {
          try {
            const data = JSON.parse(message.body);
            console.log('Received WebSocket message:', data);

            // Highlight status updates using Sonner toast
            if (data.status === 'CONFIRMED') {
              toast.success(data.message || 'Your donation has been confirmed!');
            } else if (data.status === 'REJECTED') {
              toast.error(data.message || 'Your donation has been rejected.');
            } else {
              toast.info(data.message || 'Donation update received.');
            }

            if (onMessageReceived) {
              onMessageReceived(data);
            }
          } catch (error) {
            console.error('Error parsing WS message:', error);
          }
        });
      },
      onStompError: (frame) => {
        console.error('Broker error:', frame.headers.message);
      },
    });

    stompClient.activate();
    stompClientRef.current = stompClient;

    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
        console.log('Disconnected from WebSocket');
      }
    };
  }, [userId, onMessageReceived]);

  return stompClientRef.current;
}
