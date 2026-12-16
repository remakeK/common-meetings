import { useState } from 'react';
import { Alert, Button, Stack } from '@mui/material';
import { Link } from 'react-router-dom';
import { useSession } from '../../../entities/user/model/session';
import { changeParticipation } from '../../../entities/event/api/fetchEvents';
import type { Event } from '../../../entities/event/model/types';
import { isEventPast } from '../../../shared/lib/dateUtils';

export function JoinEventButton({ event, onChange }: { event: Event; onChange: () => void }) {
  const { user, loading } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const joined = user ? event.participantIds.includes(user.id) : false;

  if (loading || user?.id === event.creatorId || isEventPast(event.date)) return null;
  if (!joined && event.participantIds.length >= event.maxParticipants) {
    return <Button disabled>Мест нет</Button>;
  }
  if (!user) return <Button component={Link} to="/login">Войти для записи</Button>;

  async function handleClick() {
    setPending(true);
    setError('');
    try {
      await changeParticipation(event.id, joined);
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось изменить участие');
    } finally {
      setPending(false);
    }
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Button
        size="small"
        variant={joined ? 'outlined' : 'contained'}
        color={joined ? 'error' : 'primary'}
        onClick={handleClick}
        disabled={pending}
      >
        {joined ? 'Выйти из события' : 'Я пойду'}
      </Button>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}
