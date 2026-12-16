export type AttendanceStatus = 'UNKNOWN' | 'PRESENT' | 'ABSENT';

export interface Participant {
  user_id: number;
  user_name: string;
  attendance_status: AttendanceStatus;
}

export interface Event {
  id: number;
  creatorId: number;
  name: string;
  description: string;
  date: string;
  location: string;
  maxParticipants: number;
  participantIds: number[];
}