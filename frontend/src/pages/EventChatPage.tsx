import { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Stack,
  Typography,
  Grow,
  Button,
} from '@mui/material';

import { fetchMessages, sendMessage } from '../entities/message/api/fetchMessages';
import { useSession } from '../entities/user/model/session';
import { useAsync } from '../shared/lib/useAsync';
import { ErrorState } from '../shared/ui/ErrorState';
import { EmptyState } from '../shared/ui/EmptyState';
import { MessageInput } from '../features/send-message/ui/MessageInput';

export function EventChatPage() {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const { user } = useSession();
  const { data, loading, error, reload, setData } = useAsync(() => fetchMessages(eventId), [eventId]);
  const messages = data ?? [];
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages.length]);

  async function handleSend(text: string) {
    const message = await sendMessage(eventId, text);
    setData((current) => current && [...current, message]);
  }

  return (
    <Container maxWidth="md" sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        Чат
      </Typography>

      {loading && (
        <Typography color="text.secondary">Загрузка сообщений…</Typography>
      )}
      {error && <ErrorState onRetry={reload} message={`Не удалось загрузить чат: ${error}`} />}

      {!loading && !error && (
        <Paper sx={{ p: 2 }}>
          <Button size="small" onClick={reload}>Обновить сообщения</Button>
          <Stack
            ref={scrollRef}
            spacing={2}
            sx={{ maxHeight: 500, overflowY: 'auto', pr: 1 }}
          >
            {messages.length === 0 ? (
              <EmptyState
                title="Сообщений пока нет"
                description="Напишите первым!"
              />
            ) : (
              messages.map((m) => {
                const isMine = m.sender_id === user?.id;
                return (
                  <Grow in key={m.id} timeout={300}>
                    <Stack
                      sx={{ alignItems: isMine ? 'flex-end' : 'flex-start' }}
                    >
                      <Paper
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          backgroundColor: isMine ? 'primary.dark' : 'grey.800',
                          maxWidth: '75%',
                        }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          {m.sender_name}
                        </Typography>
                        <Typography>{m.content}</Typography>
                      </Paper>
                    </Stack>
                  </Grow>
                );
              })
            )}
          </Stack>

          <Box sx={{ mt: 2 }}>
            <MessageInput onSend={handleSend} />
          </Box>
        </Paper>
      )}
    </Container>
  );
}