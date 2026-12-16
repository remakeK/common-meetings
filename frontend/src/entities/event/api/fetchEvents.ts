import { api } from '../../../shared/api/client';
import type { AttendanceStatus, Event, Participant } from '../model/types';

interface EventResponse {
  id: number;
  creator_id: number;
  name: string;
  description: string;
  date: string;
  location: string;
  max_participants: number;
  participant_ids: number[];
}

function toEvent(data: EventResponse): Event {
  const { creator_id, max_participants, participant_ids, ...event } = data;
  return { ...event, creatorId: creator_id, maxParticipants: max_participants, participantIds: participant_ids };
}

export async function fetchEvents(upcomingOnly = false) {
  const path = upcomingOnly ? '/events/?upcoming_only=true' : '/events/';
  return (await api<EventResponse[]>(path)).map(toEvent);
}

export async function fetchEventById(id: number) {
  return toEvent(await api<EventResponse>(`/events/${id}`));
}

type EventValues = Pick<Event, 'name' | 'description' | 'date' | 'location' | 'maxParticipants'>;

export async function saveEvent({ maxParticipants, date, ...values }: EventValues, id?: number) {
  const result = await api<EventResponse>(id === undefined ? '/events/' : `/events/${id}`, {
    method: id === undefined ? 'POST' : 'PUT',
    body: JSON.stringify({ ...values, date: new Date(date).toISOString(), max_participants: maxParticipants }),
  }, true);
  return toEvent(result);
}

export function deleteEvent(id: number) {
  return api<void>(`/events/${id}`, { method: 'DELETE' }, true);
}

export function fetchParticipants(id: number) {
  return api<Participant[]>(`/events/${id}/participants`);
}

export function changeParticipation(id: number, joined: boolean) {
  return api(`/events/${id}/${joined ? 'leave' : 'join'}`, {
    method: joined ? 'DELETE' : 'POST',
  }, true);
}

export function markAttendance(id: number, userId: number, status: Exclude<AttendanceStatus, 'UNKNOWN'>) {
  return api<Participant>(`/events/${id}/participants/${userId}/attendance`, {
    method: 'PATCH', body: JSON.stringify({ status }),
  }, true);
}
