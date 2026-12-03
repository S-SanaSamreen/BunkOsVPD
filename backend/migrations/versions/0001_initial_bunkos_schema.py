"""Initial BunkOS VPD non-destructive schema migration

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-02
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

from app.core.database import Base
import app.models  # noqa: F401

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Non-destructive migration:
    1. Inspects existing Supabase/PostgreSQL tables first.
    2. Creates only missing tables from SQLAlchemy metadata (checkfirst=True).
    3. Adds missing organization_id column to pre-existing Supabase tables
       (fuel_prices, fuel_price_revisions, shifts, meter_readings, payment_reconciliations)
       without dropping or truncating existing rows.
    """
    bind = op.get_bind()
    inspector = inspect(bind)
    existing_tables = set(inspector.get_table_names())

    # Create only missing tables
    Base.metadata.create_all(bind=bind, checkfirst=True)

    # Safely add organization_id & attachments if pre-existing tables lacked them
    preexisting_org_tables = [
        "fuel_prices",
        "fuel_price_revisions",
        "shifts",
        "meter_readings",
        "payment_reconciliations",
    ]
    for tbl in preexisting_org_tables:
        if tbl in existing_tables:
            cols = {c["name"] for c in inspector.get_columns(tbl)}
            if "organization_id" not in cols:
                op.add_column(tbl, sa.Column("organization_id", sa.String(length=64), nullable=True))
            if tbl == "payment_reconciliations" and "attachments" not in cols:
                op.add_column(tbl, sa.Column("attachments", sa.JSON(), nullable=True))


def downgrade() -> None:
    # Non-destructive policy: never drop pre-existing Supabase operational tables on downgrade
    pass
