from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.user_event import UserEvent
from app.repositories.event_repository import EventRepository
from app.repositories.user_event_repository import UserEventRepository
from app.repositories.user_repository import UserRepository

class UserEventService:
    def __init__(self, db: Session):
        self.db = db
        self.event_repository = EventRepository(db)
        self.user_repository = UserRepository(db)
        self.user_event_repository = UserEventRepository(db)

    @staticmethod
    def event_has_started(event) -> bool:
        date = event.date.replace(tzinfo=event.date.tzinfo or timezone.utc)
        return date <= datetime.now(timezone.utc)

    def get_participants(self, event_id: int) -> list[UserEvent]:
        event = self.event_repository.get_by_id(event_id)
        if event is None:
            raise ValueError("Мероприятие не найдено")
        return self.user_event_repository.get_by_event(event_id)

    def join(self, user_id: int, event_id: int) -> UserEvent:
        user = self.user_repository.get_by_id(user_id)
        event = self.event_repository.get_by_id(event_id, for_update=True)
        if user is None:
            raise ValueError("Пользователь не найден")
        if event is None:
            raise ValueError("Мероприятие не найдено")

        if self.event_has_started(event):
            raise ValueError("Запись на прошедшее событие закрыта")

        existing = self.user_event_repository.get_membership(user_id, event_id)
        if existing is not None:
            raise ValueError("Пользователь уже записан на мероприятие")

        participant_count = self.user_event_repository.count_by_event(event_id)
        if participant_count >= event.max_participants:
            raise ValueError("На мероприятии больше нет свободных мест")

        membership = UserEvent(
            user_id=user_id,
            event_id=event_id,
            attendance_status="UNKNOWN",
        )
        try:
            self.user_event_repository.create(membership)
            self.db.commit()
            return membership
        except Exception:
            self.db.rollback()
            raise

    def leave(self, user_id: int, event_id: int) -> None:
        membership = self.user_event_repository.get_membership(user_id, event_id)
        if membership is None:
            raise ValueError("Пользователь не записан на мероприятие")

        event = self.event_repository.get_by_id(event_id)
        if event is not None and event.creator_id == user_id:
            raise ValueError("Создатель не может выйти из своего мероприятия")

        try:
            self.user_event_repository.delete(membership)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

    def mark_attendance(
        self,
        user_id: int,
        event_id: int,
        status: str,
        current_user_id: int,
    ) -> UserEvent:
        event = self.event_repository.get_by_id(event_id)
        if event is None:
            raise ValueError("Мероприятие не найдено")

        if current_user_id not in (event.creator_id, user_id):
            raise PermissionError("Можно отметить себя или участников своего события")

        if not self.event_has_started(event):
            raise ValueError("Посещение можно отметить после даты события")

        if status not in ("PRESENT", "ABSENT"):
            raise ValueError("Статус должен быть PRESENT или ABSENT")


        membership = self.user_event_repository.get_membership(user_id, event_id)
        if membership is None:
            raise ValueError("Участник не записан на мероприятие")

        try:
            membership.attendance_status = status
            self.db.commit()
            self.db.refresh(membership)
            return membership
        except Exception:
            self.db.rollback()
            raise