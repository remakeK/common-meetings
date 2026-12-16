import { useState } from 'react';
import { useSession } from '../../entities/user/model/session';
import { Alert, AppBar, Toolbar, Typography, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export function Header() {
  const { user, loading, logout } = useSession();
  const [logoutError, setLogoutError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    setLogoutError('');
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Не удалось выйти');
    } finally {
      setPending(false);
    }
  }
  return (
    <AppBar position="static" sx={{ backgroundColor: '#1E293B' }}>
      <Toolbar sx={{ flexWrap: "wrap" }}>
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{
            flexGrow: 1,
            color: '#FFFFFF',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Поход на события вместе
        </Typography>

        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <Button
            component={RouterLink}
            to="/events"
            sx={{ color: '#FFFFFF', textTransform: 'none' }}
          >
            Все события
          </Button>

          {user && <>
          <Button
            component={RouterLink}
            to="/events/joined"
            sx={{ color: '#FFFFFF', textTransform: 'none' }}
          >
            Мои события
          </Button>

          <Button
            component={RouterLink}
            variant="contained"
            to="/events/create"
            sx={{
              backgroundColor: '#3B82F6',
              color: '#FFFFFF',
              borderRadius: 2,
              textTransform: 'none',
              '&:hover': { backgroundColor: '#2563EB' },
            }}
          >
            + Создать событие
          </Button>
          <Button color="inherit" disabled={pending} onClick={handleLogout}>Выйти</Button>
          </>}
          {!loading && !user && <Button component={RouterLink} to="/login">Войти</Button>}
        </Box>
      </Toolbar>
      {logoutError && <Alert severity="error" onClose={() => setLogoutError("")}>{logoutError}</Alert>}
    </AppBar>
  );
}