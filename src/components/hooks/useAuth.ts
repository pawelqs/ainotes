// useAuth Hook - zarządzanie stanem autentykacji
// Wzorowane na: https://github.com/przeprogramowani/ai-rules-builder

import { useState } from 'react';
import {
  authService,
  type LoginFormData,
  type RegisterFormData,
} from '@/lib/services/auth.service';

interface User {
  id: string;
  email: string | null;
}

export const useAuth = () => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAuthAction = async <T>(action: (data: T) => Promise<{ user: User }>, data: T) => {
    try {
      setIsLoading(true);
      setError(null);
      return await action(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const login = (data: LoginFormData) => handleAuthAction(authService.login, data);

  const register = (data: RegisterFormData) => handleAuthAction(authService.register, data);

  const logout = async () => {
    try {
      setIsLoading(true);
      setError(null);
      await authService.logout();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    login,
    register,
    logout,
    error,
    isLoading,
  };
};

