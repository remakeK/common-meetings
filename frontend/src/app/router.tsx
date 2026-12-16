import { Navigate, Route, Routes } from 'react-router-dom';

import { EventsPage } from '../pages/EventsPage';
import {LoginPage} from "../pages/LoginPage";
import {RegistrationPage} from "../pages/RegistrationPage"
import { HomePage } from '../pages/HomePage';
import { CreateEventPage, EditEventPage } from '../pages/CreateEventPage';
import {EventPage} from '../pages/EventPage';
import {EventChatPage} from '../pages/EventChatPage';
import {MyEventsPage} from '../pages/MyEventsPage';

import type { ReactNode } from 'react';
import { useSession } from '../entities/user/model/session';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useSession();
  if (loading) return <p>Проверка сессии…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registration" element={<RegistrationPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/create" element={<RequireAuth><CreateEventPage /></RequireAuth>} />
      <Route path="/events/:id" element={<EventPage />} />
      <Route path="/events/:id/edit" element={<RequireAuth><EditEventPage /></RequireAuth>} />
      <Route path="/events/:id/chat" element={<RequireAuth><EventChatPage /></RequireAuth>} />
      <Route path="/events/joined" element={<RequireAuth><MyEventsPage /></RequireAuth>} />
    </Routes>
  );
}