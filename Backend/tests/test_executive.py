import os
from decimal import Decimal
from uuid import uuid4

import pytest
from starlette.testclient import TestClient

from app.auth import hash_password
from app.config import Settings
from app.db import Database
from app.main import create_app


def test_executive_endpoints_require_global_role_and_return_aggregates() -> None:
    database = _database_from_env()
    database.connect()
    try:
        executive = _create_user(database, "Executive", system_role="executive_management")
        project = _create_project(database, executive["id"], "Executive Portfolio Project", "USD", "1000.00")
        _add_member(database, project["id"], executive["id"], "PM")
        milestone = _create_milestone(database, project["id"], executive["id"])
        _set_spend(database, project["id"], milestone["id"], "250.00")
        app = create_app(settings=_settings(os.getenv("DATABASE_URL")), database=database)

        with TestClient(app) as client:
            token = _login(client, executive["email"])
            headers = {"Authorization": f"Bearer {token}"}
            overview = client.get("/api/v1/executive/overview", headers=headers)
            portfolio = client.get("/api/v1/executive/portfolio", headers=headers)
            detail = client.get(f"/api/v1/executive/portfolio/{project['id']}", headers=headers)
            budget = client.get(f"/projects/{project['id']}/budget", headers=headers)

        assert overview.status_code == 200
        assert portfolio.status_code == 200
        assert detail.status_code == 200
        assert detail.json()["project"]["actual_spend"] == budget.json()["spent"] == "250.00"
        assert detail.json()["project"]["utilisation_pct"] == "25.00"
        assert detail.json()["financial_summary"]["actual_spend"] == "250.00"
        assert detail.json()["financial_summary"]["currency"] == "USD"
        assert all(detail.json()["financial_summary"][field] is None for field in _missing_finance_fields())
    finally:
        database.close()


@pytest.mark.parametrize("project_role", ["PM", "Team Member", "Finance"])
def test_project_roles_without_executive_management_are_forbidden(project_role: str) -> None:
    database = _database_from_env()
    database.connect()
    try:
        user = _create_user(database, f"Non Executive {project_role}")
        project = _create_project(database, user["id"], f"Forbidden {project_role}", "USD", "0")
        _add_member(database, project["id"], user["id"], project_role)
        app = create_app(settings=_settings(os.getenv("DATABASE_URL")), database=database)

        with TestClient(app) as client:
            token = _login(client, user["email"])
            headers = {"Authorization": f"Bearer {token}"}
            responses = [
                client.get("/api/v1/executive/overview", headers=headers),
                client.get("/api/v1/executive/portfolio", headers=headers),
                client.get(f"/api/v1/executive/portfolio/{project['id']}", headers=headers),
            ]

        assert [response.status_code for response in responses] == [403, 403, 403]
    finally:
        database.close()


def test_executive_financial_summary_groups_currencies_without_cross_currency_totals() -> None:
    database = _database_from_env()
    database.connect()
    try:
        executive = _create_user(database, "Multi Currency Executive", system_role="executive_management")
        usd = _create_project(database, executive["id"], "USD Project", "USD", "1000.00")
        kes = _create_project(database, executive["id"], "KES Project", "KES", "2000.00")
        usd_milestone = _create_milestone(database, usd["id"], executive["id"])
        kes_milestone = _create_milestone(database, kes["id"], executive["id"])
        _set_spend(database, usd["id"], usd_milestone["id"], "100.00")
        _set_spend(database, kes["id"], kes_milestone["id"], "200.00")
        app = create_app(settings=_settings(os.getenv("DATABASE_URL")), database=database)

        with TestClient(app) as client:
            token = _login(client, executive["email"])
            response = client.get("/api/v1/executive/overview", headers={"Authorization": f"Bearer {token}"})

        assert response.status_code == 200
        by_currency = {item["currency"]: item for item in response.json()["financial_summary"]}
        assert by_currency["USD"]["approved"] == "1000.00"
        assert by_currency["USD"]["actual_spend"] == "100.00"
        assert by_currency["KES"]["approved"] == "2000.00"
        assert by_currency["KES"]["actual_spend"] == "200.00"
    finally:
        database.close()


def test_executive_attention_returns_all_supported_rules_and_excludes_completed_projects() -> None:
    database = _database_from_env()
    database.connect()
    try:
        executive = _create_user(database, "Attention Executive", system_role="executive_management")
        project = _create_project(database, executive["id"], "Attention Rules Project", "USD", "1000.00")
        completed = _create_project(database, executive["id"], "Completed Attention Project", "USD", "1.00")
        _add_member(database, project["id"], executive["id"], "PM")
        _add_member(database, completed["id"], executive["id"], "PM")
        overdue = _create_milestone_at_offset(database, project["id"], executive["id"], -40)
        _set_spend(database, project["id"], overdue["id"], "1250.00")
        _create_risk(database, project["id"], "Critical delivery risk")
        _set_project_dates_and_updated_at(database, project["id"], end_offset=10, updated_offset=-30)
        completed_milestone = _create_milestone_at_offset(database, completed["id"], executive["id"], -60)
        _set_spend(database, completed["id"], completed_milestone["id"], "10.00")
        _set_project_status(database, completed["id"], "Completed")

        app = create_app(settings=_settings(os.getenv("DATABASE_URL")), database=database)
        with TestClient(app) as client:
            token = _login(client, executive["email"])
            headers = {"Authorization": f"Bearer {token}"}
            response = client.get(f"/api/v1/executive/attention?lead={executive['id']}", headers=headers)
            forbidden = client.get(f"/api/v1/executive/attention?lead={executive['id']}", headers={"Authorization": f"Bearer {_login(client, _create_user(database, 'Attention Non Executive')['email'])}"})

        assert response.status_code == 200
        body = response.json()
        rule_types = {item["rule_type"] for item in body["items"]}
        assert {"approaching_end_date", "overdue_milestone", "budget_exceeded", "stale_update", "critical_risk"} <= rule_types
        assert all(item["project_id"] == str(project["id"]) for item in body["items"])
        for item in body["items"]:
            assert item["what_happened"]
            assert item["why_it_matters"]
            assert item["responsible_person"]
            assert item["required_action"]
            assert isinstance(item["intervention_required"], bool)
        assert all(item["project_id"] != str(completed["id"]) for item in body["items"])
        assert {item["rule_type"] for item in body["unsupported_rule_types"]} == {"funder_reporting_deadline", "management_approval_blocker", "resource_shortage"}
        assert forbidden.status_code == 403
    finally:
        database.close()


def _missing_finance_fields() -> tuple[str, ...]:
    return ("commitments", "forecast_expenditure", "funds_received", "funding_balance", "budget_variance", "forecast_end_balance")


def _database_from_env() -> Database:
    return Database(_settings(os.getenv("DATABASE_URL")))


def _settings(database_url: str | None) -> Settings:
    return Settings(
        app_name="SENSES Executive Tests",
        database_url=database_url or "",
        log_level="INFO",
        db_pool_min_size=1,
        db_pool_max_size=2,
        auth_token_secret="executive-test-secret",
        access_token_expire_minutes=60,
        cors_allowed_origins=("http://localhost:5173",),
    )


def _create_user(database: Database, name: str, system_role: str | None = None) -> dict:
    email = f"{uuid4().hex}@example.com"
    with database.session() as session:
        user = session.fetch_one("INSERT INTO users (name, email, system_role) VALUES (%s, %s, %s) RETURNING id, name, email", (name, email, system_role))
        session.execute("INSERT INTO user_credentials (user_id, password_hash) VALUES (%s, %s)", (user["id"], hash_password("executive-password")))
        return user


def _create_project(database: Database, lead_id, name: str, currency: str, allocated: str) -> dict:
    with database.session() as session:
        return session.fetch_one(
            """
            INSERT INTO projects (name, description, project_lead_id, start_date, end_date, status, currency, budget_allocated)
            VALUES (%s, %s, %s, CURRENT_DATE, CURRENT_DATE + 30, 'Active', %s, %s)
            RETURNING id, name
            """,
            (name, name, lead_id, currency, Decimal(allocated)),
        )


def _add_member(database: Database, project_id, user_id, role: str) -> None:
    with database.session() as session:
        session.execute("INSERT INTO project_members (project_id, user_id, role) VALUES (%s, %s, %s)", (project_id, user_id, role))


def _create_milestone(database: Database, project_id, created_by) -> dict:
    with database.session() as session:
        return session.fetch_one(
            "INSERT INTO project_milestones (project_id, name, target_date, status, created_by) VALUES (%s, %s, CURRENT_DATE + 5, 'Not Started', %s) RETURNING id",
            (project_id, f"Milestone {uuid4().hex}", created_by),
        )


def _set_spend(database: Database, project_id, milestone_id, actual_spend: str) -> None:
    with database.session() as session:
        session.execute(
            "INSERT INTO project_milestone_finance (milestone_id, project_id, allocated, actual_spend) VALUES (%s, %s, %s, %s)",
            (milestone_id, project_id, Decimal(actual_spend), Decimal(actual_spend)),
        )


def _create_milestone_at_offset(database: Database, project_id, created_by, day_offset: int) -> dict:
    with database.session() as session:
        return session.fetch_one(
            "INSERT INTO project_milestones (project_id, name, target_date, status, created_by) VALUES (%s, %s, CURRENT_DATE + %s, 'Not Started', %s) RETURNING id",
            (project_id, f"Attention Milestone {uuid4().hex}", day_offset, created_by),
        )


def _create_risk(database: Database, project_id, title: str) -> None:
    with database.session() as session:
        session.execute(
            "INSERT INTO project_risks_issues (project_id, item_type, title, likelihood, impact, status) VALUES (%s, 'Risk', %s, 'High', 'High', 'Open')",
            (project_id, title),
        )


def _set_project_dates_and_updated_at(database: Database, project_id, end_offset: int, updated_offset: int) -> None:
    with database.session() as session:
        session.execute("ALTER TABLE projects DISABLE TRIGGER set_projects_updated_at")
        session.execute("ALTER TABLE project_milestones DISABLE TRIGGER set_project_milestones_updated_at")
        try:
            session.execute(
                "UPDATE projects SET end_date = CURRENT_DATE + %s, updated_at = CURRENT_TIMESTAMP + (%s * INTERVAL '1 day') WHERE id = %s",
                (end_offset, updated_offset, project_id),
            )
            session.execute(
                "UPDATE project_milestones SET updated_at = CURRENT_TIMESTAMP + (%s * INTERVAL '1 day') WHERE project_id = %s",
                (updated_offset, project_id),
            )
        finally:
            session.execute("ALTER TABLE project_milestones ENABLE TRIGGER set_project_milestones_updated_at")
            session.execute("ALTER TABLE projects ENABLE TRIGGER set_projects_updated_at")


def _set_project_status(database: Database, project_id, status: str) -> None:
    with database.session() as session:
        session.execute("UPDATE projects SET status = %s WHERE id = %s", (status, project_id))


def _login(client: TestClient, email: str) -> str:
    response = client.post("/auth/login", json={"email": email, "password": "executive-password"})
    assert response.status_code == 200
    return response.json()["access_token"]
