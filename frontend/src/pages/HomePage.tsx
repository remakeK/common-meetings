import { Container, Typography, Grid } from '@mui/material';

import { EventCardSmall } from '../entities/event/ui/EventCardSmall';
import { EventCardJoined } from '../entities/event/ui/EventCardJoined';
import { fetchEvents } from '../entities/event/api/fetchEvents';
import { useAsync } from '../shared/lib/useAsync';
import { EventsGridSkeleton } from '../shared/ui/PageLoader';
import { ErrorState } from '../shared/ui/ErrorState';

import { useSession } from '../entities/user/model/session';
import { selectUpcoming } from '../entities/event/model/selectors';
import { EmptyState } from '../shared/ui/EmptyState';
import type { Event } from '../entities/event/model/types';

export function HomePage() {
  const { user } = useSession();
  const { data: events, loading, error, reload } = useAsync(fetchEvents, []);

  const upcoming = selectUpcoming(events ?? []).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const isMine = (event: Event) => Boolean(user && event.participantIds.includes(user.id));
  const nearestEvents = upcoming.filter((event) => !isMine(event)).slice(0, 3);
  const myEvents = upcoming.filter(isMine).slice(0, 3);

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        Ближайшие события
      </Typography>

      {loading && <EventsGridSkeleton />}
      {error && <ErrorState onRetry={reload} message={`Не удалось загрузить события: ${error}`} />}

      {!loading && !error && (
        <>
          <Grid container spacing={2}>
            {nearestEvents.map((event) => (
              <Grid key={event.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <EventCardSmall event={event} onChange={reload} />
              </Grid>
            ))}
          </Grid>

          {nearestEvents.length === 0 && <EmptyState title="Нет ближайших событий" />}
          {user && <>
          <Typography variant="h4" sx={{ mt: 4, mb: 2 }}>
            Мои события
          </Typography>

          <Grid container spacing={2}>
            {myEvents.map((event) => (
              <Grid key={event.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <EventCardJoined event={event} onChange={reload} />
              </Grid>
            ))}
          </Grid>
          {myEvents.length === 0 && <EmptyState title="У вас нет предстоящих событий" />}
          </>}
        </>
      )}
    </Container>
  );
}