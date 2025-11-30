import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/components/hooks/useAuth';

export default function LogoutButton() {
  const { logout, isLoading } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      // Przekierowanie do strony logowania
      window.location.href = '/login';
    } catch (err) {
      console.error('Logout failed:', err);
      // W przypadku błędu i tak przekieruj
      window.location.href = '/login';
    }
  };

  return (
    <Button
      onClick={handleLogout}
      variant="ghost"
      size="sm"
      disabled={isLoading}
      aria-label="Wyloguj się"
      data-testid="logout-button"
    >
      <LogOut />
      {isLoading ? 'Wylogowywanie...' : 'Wyloguj'}
    </Button>
  );
}

