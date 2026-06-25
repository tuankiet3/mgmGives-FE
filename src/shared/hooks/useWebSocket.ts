import { Client } from '@stomp/stompjs';
import { useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';
import { toast } from 'sonner';

export function useWebSocket(
  // biome-ignore lint/suspicious/noExplicitAny: WebSocket message data can be any payload structure
  onMessageReceived?: (data: any) => void, // eslint-disable-line @typescript-eslint/no-explicit-any
  topic?: string,
) {
  const stompClientRef = useRef<Client | null>(null);
  const onMessageReceivedRef = useRef(onMessageReceived);

  // Keep ref updated with latest callback
  useEffect(() => {
    onMessageReceivedRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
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
        stompClient.subscribe('/user/queue/donations', (message) => {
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

            if (onMessageReceivedRef.current) {
              onMessageReceivedRef.current(data);
            }
          } catch (error) {
            console.error('Error parsing WS message:', error);
          }
        });

        if (topic) {
          stompClient.subscribe(topic, (message) => {
            try {
              const data = JSON.parse(message.body);
              console.log(`Received WebSocket message on ${topic}:`, data);
              if (onMessageReceivedRef.current) {
                onMessageReceivedRef.current(data);
              }
            } catch (error) {
              console.error('Error parsing WS message:', error);
            }
          });
        }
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
  }, [topic]);
}
