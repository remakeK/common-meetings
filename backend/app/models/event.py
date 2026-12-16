from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Event(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    max_participants: Mapped[int] = mapped_column(Integer, nullable=False)

    creator_id: Mapped[int] = mapped_column(               # <-- ВЕРНУТЬ
        ForeignKey("users.id"), nullable=False
    )

    @property
    def participant_ids(self) -> list[int]:
        return [membership.user_id for membership in self.memberships]

    creator: Mapped["User"] = relationship(back_populates="created_events")
    memberships: Mapped[list["UserEvent"]] = relationship(
        back_populates="event",
        cascade="all, delete",
        passive_deletes=True,
    )
    chat: Mapped["Chat | None"] = relationship(
        back_populates="event",
        uselist=False,
        cascade="all, delete",
    )