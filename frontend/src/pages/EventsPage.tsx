import { useState } from 'react';
import { Button, Container, Typography, Grid, Stack, TextField } from '@mui/material';

import { EventCardSmall } from '../entities/event/ui/EventCardSmall';
import { fetchEvents } from '../entities/event/api/fetchEvents';
import { useAsync } from '../shared/lib/useAsync';
import { EventsGridSkeleton } from '../shared/ui/PageLoader';
import { ErrorState } from '../shared/ui/ErrorState';
import { EmptyState } from '../shared/ui/EmptyState';

export function EventsPage() {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const { data, loading, error, reload } = useAsync(() => fetchEvents(true), []);
  const events = data?.filter((event) =>
    event.name.toLocaleLowerCase().includes(name.trim().toLocaleLowerCase()) &&
    (!date || new Date(event.date).toLocaleDateString('sv-SE') === date) &&
    (!availableOnly || event.participantIds.length < event.maxParticipants),
  );

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        Все события
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField label="Название" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Дата" type="date" value={date} onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }} />
        <Button
          variant={availableOnly ? 'contained' : 'outlined'}
          aria-pressed={availableOnly}
          onClick={() => setAvailableOnly((enabled) => !enabled)}
        >
          Только со свободными местами
        </Button>
      </Stack>

      {loading && <EventsGridSkeleton />}

      {error && <ErrorState onRetry={reload} message={`Не удалось загрузить события: ${error}`} />}

      {!loading && !error && events && events.length === 0 && (
        <EmptyState
          title="Подходящих событий нет"
        />
      )}

      {!loading && !error && events && events.length > 0 && (
        <Grid container spacing={2}>
          {events.map((event) => (
            <Grid key={event.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <EventCardSmall event={event} onChange={reload} />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}
