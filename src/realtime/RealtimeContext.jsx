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
  const [notificationRevision, setNotificationRevision] = useState(0);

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
    const handleBookingCreated = () => {
      if (!active || localStorage.getItem('token') !== token) return;
      setNotificationRevision((current) => current + 1);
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
      notificationRevision,
    }),
    [notificationRevision],
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}
