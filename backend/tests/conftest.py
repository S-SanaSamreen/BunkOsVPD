import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

# Configure test DB before importing app
_tmp_db = os.path.join(tempfile.gettempdir(), "bunkos_pytest.db")
os.environ["APP_ENV"] = "test"
os.environ["AUTH_USE_SUPABASE"] = "false"
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db}"
os.environ["SUPABASE_DB_URL"] = ""

from app.core.database import Base, get_db  # noqa: E402
from app.core.seed import seed_database_if_empty  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    if os.path.exists(_tmp_db):
        os.remove(_tmp_db)

    engine = create_engine(f"sqlite:///{_tmp_db}", connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        seed_database_if_empty(db)
    finally:
        db.close()

    app = create_app()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as c:
        yield c

    engine.dispose()
    if os.path.exists(_tmp_db):
        try:
            os.remove(_tmp_db)
        except OSError:
            pass


def login_headers(client: TestClient, email: str, password: str = "password123") -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200, res.text
    token = res.json()["tokens"]["accessToken"]
    return {"Authorization": f"Bearer {token}"}
