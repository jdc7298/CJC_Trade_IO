from uuid import UUID

from sqlalchemy.orm import Session

from app.models import AuditEvent


def record_audit(db: Session, action: str, detail: str, actor_user_id: UUID | None = None) -> None:
    db.add(AuditEvent(actor_user_id=actor_user_id, action=action, detail=detail))
