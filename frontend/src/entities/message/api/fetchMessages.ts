import { api } from '../../../shared/api/client';
import type { Message } from '../model/types';

export async function fetchMessages(eventId: number) {
  await api(`/chats/${eventId}`, { method: 'POST' }, true);
  return api<Message[]>(`/chats/${eventId}/messages`, {}, true);
}

export function sendMessage(eventId: number, content: string) {
  return api<Message>(`/chats/${eventId}/messages`, {
    method: 'POST', body: JSON.stringify({ content }),
  }, true);
}
