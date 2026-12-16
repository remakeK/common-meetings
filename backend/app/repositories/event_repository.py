from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload
from app.models.event import Event

class EventRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, event_id: int, *, for_update: bool = False) -> Event | None:
        statement = select(Event).where(Event.id == event_id)
        if for_update:
            statement = statement.with_for_update()
        return self.db.scalar(statement)

    def get_all(self, *, upcoming_only: bool = False) -> list[Event]:
        statement = select(Event).options(selectinload(Event.memberships))
        if upcoming_only:
            statement = statement.where(Event.date > func.now())
        return list(self.db.scalars(statement).all())

    def get_by_creator(self, creator_id: int) -> list[Event]:
        return list(
            self.db.scalars(
                select(Event).options(selectinload(Event.memberships)).where(Event.creator_id == creator_id)
            ).all()
        )

    def create(self, event: Event) -> Event:
        self.db.add(event)
        self.db.flush()
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
