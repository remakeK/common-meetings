import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, CardActions, CardContent, Container, Divider, Stack, Typography } from '@mui/material';
import { deleteEvent, fetchEventById, fetchParticipants, markAttendance } from '../entities/event/api/fetchEvents';
import type { Participant } from '../entities/event/model/types';
import { useSession } from '../entities/user/model/session';
import { JoinEventButton } from '../features/join-event/ui/JoinEventButton';
import { OpenChatButton } from '../features/open-event-chat/ui/OpenChatButton';
import { api } from '../shared/api/client';
import { isEventPast } from '../shared/lib/dateUtils';
import { formatEventDate } from '../shared/lib/formatDate';
import { useAsync } from '../shared/lib/useAsync';
import { ErrorState } from '../shared/ui/ErrorState';
import { EventDetailsSkeleton } from '../shared/ui/PageLoader';

const attendanceLabels = {
  UNKNOWN: 'Не отмечено',
  PRESENT: 'Присутствовал',
  ABSENT: 'Отсутствовал',
};

export function EventPage() {
  const eventId = Number(useParams().id);
  const navigate = useNavigate();
  const { user } = useSession();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState('');
  const { data, loading, error, reload, setData } = useAsync(async () => {
    const event = await fetchEventById(eventId);
    const [participants, creator] = await Promise.all([
      fetchParticipants(eventId),
      api<{ name: string }>(`/users/${event.creatorId}`),
    ]);
    return { event, participants, creator };
  }, [eventId]);

  async function runAction(action: () => Promise<void>) {
    setPending(true);
    setActionError('');
    try {
      await action();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Не удалось сохранить изменения');
    } finally {
      setPending(false);
    }
  }

  function updateAttendance(participant: Participant, status: 'PRESENT' | 'ABSENT') {
    void runAction(async () => {
      const updated = await markAttendance(eventId, participant.user_id, status);
      setData((current) => current && current.event.id === eventId ? {
        ...current,
        participants: current.participants.map((p) => p.user_id === updated.user_id ? updated : p),
      } : current);
    });
  }

  const event = data?.event;
  const isCreator = user?.id === event?.creatorId;
  const isJoined = user && event?.participantIds.includes(user.id);
  const isPast = event && isEventPast(event.date);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {loading && <EventDetailsSkeleton />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && data && event && (
        <Card sx={{ borderRadius: 4 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h3">{event.name}</Typography>
              <Typography color="text.secondary">{formatEventDate(event.date)} · {event.location}</Typography>
              <Typography>Организатор: {data.creator.name}</Typography>
              <Divider />
              <Typography>{event.description}</Typography>
              <Divider />
              <Typography variant="h5">Участники</Typography>
              <Typography>{data.participants.length} / {event.maxParticipants}</Typography>
              {data.participants.map((participant) => (
                <Stack key={participant.user_id} spacing={1} direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' } }}>
                  <Typography>{participant.user_name}{isPast && ` · ${attendanceLabels[participant.attendance_status]}`}</Typography>
                  {isPast && (isCreator || user?.id === participant.user_id) && (
                    <Stack direction="row" spacing={1}>
                      <Button size="small" disabled={pending || participant.attendance_status === 'PRESENT'}
                        onClick={() => updateAttendance(participant, 'PRESENT')}>Был</Button>
                      <Button size="small" disabled={pending || participant.attendance_status === 'ABSENT'}
                        onClick={() => updateAttendance(participant, 'ABSENT')}>Не был</Button>
                    </Stack>
                  )}
                </Stack>
              ))}
              {actionError && <Alert severity="error">{actionError}</Alert>}
            </Stack>
          </CardContent>

          <CardActions sx={{ flexWrap: 'wrap', px: 2, pb: 2 }}>
            <JoinEventButton event={event} onChange={reload} />
            {(isJoined || isCreator) && <OpenChatButton eventId={event.id} />}
            {isCreator && (
              <>
                <Button component={Link} to={`/events/${event.id}/edit`} disabled={pending}>Редактировать</Button>
                <Button color="error" disabled={pending} onClick={() => {
                  if (window.confirm('Удалить событие вместе с чатом?')) {
                    void runAction(async () => {
                      await deleteEvent(event.id);
                      navigate('/events');
                    });
                  }
                }}>Удалить</Button>
              </>
            )}
          </CardActions>
        </Card>
      )}
    </Container>
  );
}
