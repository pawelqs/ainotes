// Auth Service - obsługa komunikacji z API endpoints
// Wzorowane na: https://github.com/przeprogramowani/ai-rules-builder

interface User {
  id: string;
  email: string | null;
}

interface AuthErrorResponse {
  error?: string;
  type?: string;
}

class AuthError extends Error {
  constructor(
    public status: number,
    message: string,
    public type?: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

async function handleResponse(response: Response): Promise<{ user: User }> {
  if (!response.ok) {
    const errorData = (await response.json()) as AuthErrorResponse;
    throw new AuthError(
      response.status,
      errorData.error || 'Authentication failed',
      errorData.type,
    );
  }
  return response.json() as Promise<{ user: User }>;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

export const authService = {
  login: async (data: LoginFormData): Promise<{ user: User }> => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  register: async (data: RegisterFormData): Promise<{ user: User }> => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  logout: async (): Promise<void> => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      const errorData = (await response.json()) as AuthErrorResponse;
      throw new Error(errorData.error || 'Logout failed');
    }
  },
};

