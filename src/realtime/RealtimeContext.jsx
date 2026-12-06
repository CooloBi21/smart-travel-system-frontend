import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  connectSocket,
  disconnectSocket,
} from './socket';

import { useAuth } from '../context/useAuth';
import { RealtimeContext } from './realtime-context';

export function RealtimeProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const token = isAuthenticated ? localStorage.getItem('token') : null;
  const sessionKey = token && user?.id ? `${user.id}:${user.roleCode}:${token}` : 'guest';
  return <RealtimeSession key={sessionKey} token={token} user={user}>{children}</RealtimeSession>;
}

function RealtimeSession({ children, token, user }) {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return undefined;
    }

    const socket = connectSocket(token);

    if (!socket) {
      return undefined;
    }

    let active = true;
    const handleBookingCreated = (payload) => {
      if (!active || localStorage.getItem('token') !== token) return;
      const id = `booking-${payload?.bookingId || Date.now()}`;
      setNotifications((current) => current.some((item) => item.id === id) ? current : [
        {
          id,
          type: 'booking.created',
          message:
            'Đặt tour đã được tạo và đang chờ thanh toán.',
          payload,
        },
        ...current,
      ]);
    };

    socket.on(
      'booking.created',
      handleBookingCreated,
    );

    return () => {
      active = false;
      socket.off(
        'booking.created',
        handleBookingCreated,
      );
      disconnectSocket();
    };
  }, [token, user?.roleCode]);

  const value = useMemo(
    () => ({
      notifications,
      clearNotifications: () => setNotifications([]),
      removeNotification: (notificationId) => {
        setNotifications((current) =>
          current.filter(
            (item) => item.id !== notificationId,
          ),
        );
      },
    }),
    [notifications],
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}
