import { useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';
import {
  isFutureDate,
  isNotEmpty,
  isPositiveInt,
  maxLen,
  minLen,
} from '../../../shared/lib/validation';

import type { Event } from '../../../entities/event/model/types';

export interface CreateEventFormValues {
  name: string;
  description: string;
  date: string;
  location: string;
  maxParticipants: number;
}

interface CreateEventFormProps {
  event?: Event;
  onSubmit: (values: CreateEventFormValues) => Promise<void> | void;
}

type Errors = Partial<Record<keyof CreateEventFormValues | 'form', string>>;

function localDate(iso: string) {
  const date = new Date(iso);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function CreateEventForm({ onSubmit, event }: CreateEventFormProps) {
  const [name, setName] = useState(event?.name ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const originalDate = event ? localDate(event.date) : '';
  const [date, setDate] = useState(originalDate);
  const [location, setLocation] = useState(event?.location ?? '');
  const [maxParticipants, setMaxParticipants] = useState(event ? String(event.maxParticipants) : '');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!isNotEmpty(name)) e.name = 'Укажите название';
    else if (!minLen(name, 3)) e.name = 'Минимум 3 символа';
    else if (!maxLen(name, 100)) e.name = 'Максимум 100 символов';

    if (!isNotEmpty(description)) e.description = 'Добавьте описание';
    else if (!maxLen(description, 1000)) e.description = 'Максимум 1000 символов';

    if (!isNotEmpty(date)) e.date = 'Укажите дату';
    else if (date !== originalDate && !isFutureDate(date)) e.date = 'Дата должна быть в будущем';

    if (!isNotEmpty(location)) e.location = 'Укажите место';
    else if (!maxLen(location, 255)) e.location = 'Максимум 255 символов';

    if (!isPositiveInt(maxParticipants)) {
      e.maxParticipants = 'Минимум 1 участник';
    } else if (Number(maxParticipants) > 1000) {
      e.maxParticipants = 'Слишком большое число';
    }

    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        date: event && date === originalDate ? event.date : date,
        location: location.trim(),
        maxParticipants: Number(maxParticipants),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack spacing={2}>
        <TextField
          label="Название события"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          error={Boolean(errors.name)}
          helperText={errors.name}
        />

        <TextField
          label="Описание"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          rows={3}
          fullWidth
          error={Boolean(errors.description)}
          helperText={errors.description}
        />

        <TextField
          label="Дата и время"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          type="datetime-local"
          slotProps={{ inputLabel: { shrink: true } }}
          fullWidth
          error={Boolean(errors.date)}
          helperText={errors.date}
        />

        <TextField
          label="Место проведения"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          fullWidth
          error={Boolean(errors.location)}
          helperText={errors.location}
        />

        <TextField
          label="Максимальное количество участников"
          value={maxParticipants}
          onChange={(e) => setMaxParticipants(e.target.value)}
          type="number"
          fullWidth
          error={Boolean(errors.maxParticipants)}
          helperText={errors.maxParticipants}
        />

        <Button variant="contained" size="large" type="submit" disabled={submitting}>
          {submitting ? 'Сохранение…' : event ? 'Сохранить' : 'Создать событие'}
        </Button>
      </Stack>
    </form>
  );
}