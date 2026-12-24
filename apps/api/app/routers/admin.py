from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.deps import require_permission
from app.models import AuditEvent, User
from app.roles import Role
from app.routers.auth import to_public
from app.schemas import AdminUserUpdate, AuditEventPublic, UserPublic

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=list[UserPublic])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_permission("admin.users.read")),
) -> list[UserPublic]:
    del admin
    users = db.scalars(select(User).order_by(User.created_at.asc())).all()
    return [to_public(user) for user in users]


@router.patch("/users/{user_id}", response_model=UserPublic)
def update_user(
    user_id: UUID,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_permission("admin.users.write")),
) -> UserPublic:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if payload.role is not None:
        if user.id == admin.id and payload.role != Role.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Administrators cannot remove their own admin role.",
            )
        user.role = payload.role
    if payload.is_active is not None:
        if user.id == admin.id and payload.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Administrators cannot disable their own account.",
            )
        user.is_active = payload.is_active

    record_audit(
        db,
        "admin.user.update",
        f"Updated {user.email} role={user.role} active={user.is_active}",
        admin.id,
    )
    db.commit()
    db.refresh(user)
    return to_public(user)


@router.get("/audit", response_model=list[AuditEventPublic])
def list_audit(
    db: Session = Depends(get_db),
    admin: User = Depends(require_permission("admin.audit.read")),
) -> list[AuditEventPublic]:
    del admin
    events = db.scalars(select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(100)).all()
    return [AuditEventPublic.model_validate(event) for event in events]
