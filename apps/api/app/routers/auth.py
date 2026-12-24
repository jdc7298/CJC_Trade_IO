from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.config import get_settings
from app.db import get_db
from app.deps import get_current_user
from app.models import SimulatedAccount, User
from app.roles import Role, permissions_for
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserPublic
from app.security import COOKIE_NAME, create_access_token, hash_password, verify_password
from app.seed import ensure_user

router = APIRouter(prefix="/auth", tags=["auth"])


def to_public(user: User) -> UserPublic:
    return UserPublic(
        id=user.id,
        email=user.email,
        display_name=user.display_name,
        role=user.role,
        is_active=user.is_active,
        permissions=sorted(permissions_for(user.role)),
        created_at=user.created_at,
    )


def set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=payload.email.lower(),
        display_name=payload.display_name.strip(),
        password_hash=hash_password(payload.password),
        role=Role.CUSTOMER,
        is_active=True,
    )
    db.add(user)
    db.flush()
    db.add(SimulatedAccount(user_id=user.id))
    db.flush()
    db.refresh(user)
    from app.finance.ledger import ensure_paper_account, sync_simulated_snapshot

    paper = ensure_paper_account(db, user)
    sync_simulated_snapshot(db, user, paper)
    record_audit(db, "auth.register", f"Registered {user.email}", user.id)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    set_session_cookie(response, token)
    return AuthResponse(user=to_public(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    record_audit(db, "auth.login", f"Login {user.email}", user.id)
    db.commit()
    token = create_access_token(user.id, user.role)
    set_session_cookie(response, token)
    return AuthResponse(user=to_public(user))


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"status": "ok"}


@router.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)) -> UserPublic:
    return to_public(user)


@router.post("/dev/seed")
def seed_dev_users(db: Session = Depends(get_db)) -> dict:
    settings = get_settings()
    if settings.app_env not in {"development", "test"}:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    ensure_user(
        db,
        email=settings.seed_admin_email,
        password=settings.seed_admin_password,
        display_name="Local Admin",
        role=Role.ADMIN,
    )
    ensure_user(
        db,
        email=settings.seed_user_email,
        password=settings.seed_user_password,
        display_name="Local User",
        role=Role.CUSTOMER,
    )
    db.commit()
    return {"status": "seeded"}
