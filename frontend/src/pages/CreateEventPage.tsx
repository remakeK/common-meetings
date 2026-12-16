import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Container, Typography } from '@mui/material';
import { fetchEventById, saveEvent } from '../entities/event/api/fetchEvents';
import type { Event } from '../entities/event/model/types';
import { useSession } from '../entities/user/model/session';
import { CreateEventForm, type CreateEventFormValues } from '../features/create-event/ui/CreateEventForm';
import { useAsync } from '../shared/lib/useAsync';
import { ErrorState } from '../shared/ui/ErrorState';

export function EditEventPage() {
  const id = Number(useParams().id);
  const { user } = useSession();
  const { data: event, loading, error, reload } = useAsync(() => fetchEventById(id), [id]);

  if (loading) return <Container sx={{ mt: 3 }}>Загрузка события…</Container>;
  if (error) return <Container><ErrorState message={error} onRetry={reload} /></Container>;
  if (!event || event.creatorId !== user?.id) {
    return <Container><ErrorState message="Редактировать событие может только организатор" /></Container>;
  }
  return <CreateEventPage key={event.id} event={event} />;
}

export function CreateEventPage({ event }: { event?: Event }) {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: CreateEventFormValues) {
    setSubmitError(null);
    try {
      const saved = await saveEvent(values, event?.id);
      navigate(`/events/${saved.id}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Не удалось сохранить событие');
    }
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        {event ? 'Редактирование события' : 'Создание своего события'}
      </Typography>
      {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}
      <CreateEventForm onSubmit={handleSubmit} event={event} />
    </Container>
  );
}
