import { useCallback, useEffect, useState } from 'react';
import { getMeApi, loginApi, registerApi } from '../api/auth.api';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === 'token' && event.oldValue !== event.newValue) {
        setUser(null);
        window.location.reload();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await getMeApi();
        if (localStorage.getItem('token') !== token) return;
        const currentUser = response?.user || response;

        setUser(currentUser);
        localStorage.setItem('user', JSON.stringify(currentUser));
      } catch {
        if (localStorage.getItem('token') === token) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email, password) => {
    const response = await loginApi(email, password);

    const token = response.accessToken || response.token;

    if (!token) {
      throw new Error('Backend không trả access token.');
    }

    localStorage.setItem('token', token);

    const loggedUser = response.user || await getMeApi();
    const currentUser = loggedUser?.user || loggedUser;

    localStorage.setItem('user', JSON.stringify(currentUser));
    setUser(currentUser);

    return currentUser;
  };

  const register = async (payload) => {
    return registerApi(payload);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateCurrentUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
