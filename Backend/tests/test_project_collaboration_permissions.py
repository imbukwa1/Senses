import os
from uuid import uuid4

from starlette.testclient import TestClient

from app.main import create_app
from test_project_setup import (
    _add_project_member,
    _auth_header,
    _create_auth_user,
    _create_project,
    _database_from_env,
    _login,
    _settings,
)
from test_task_files import FakeFileStorage


def test_all_project_member_roles_can_add_risks_and_documents_but_non_members_cannot() -> None:
    database = _database_from_env()
    database.connect()
    try:
        suffix = uuid4().hex
        pm = _create_auth_user(database, "Collaboration PM", f"collaboration.pm.{suffix}@example.com")
        team = _create_auth_user(database, "Collaboration Team", f"collaboration.team.{suffix}@example.com")
        finance = _create_auth_user(database, "Collaboration Finance", f"collaboration.finance.{suffix}@example.com")
        outsider = _create_auth_user(database, "Collaboration Outsider", f"collaboration.outsider.{suffix}@example.com")
        project = _create_project(database, pm["id"], "Collaborative Project")
        _add_project_member(database, project["id"], pm["id"], "PM")
        _add_project_member(database, project["id"], team["id"], "Team Member")
        _add_project_member(database, project["id"], finance["id"], "Finance")
        storage = FakeFileStorage()
        app = create_app(settings=_settings(os.getenv("DATABASE_URL")), database=database, file_storage=storage)

        with TestClient(app) as client:
            tokens = {user["email"]: _login(client, user["email"]) for user in (team, finance, outsider)}

            team_risk = client.post(
                f"/projects/{project['id']}/setup/risks-issues",
                headers=_auth_header(tokens[team["email"]]),
                json={"item_type": "Risk", "title": "Team risk", "likelihood": "Medium", "impact": "Low"},
            )
            finance_risk = client.post(
                f"/projects/{project['id']}/setup/risks-issues",
                headers=_auth_header(tokens[finance["email"]]),
                json={"item_type": "Issue", "title": "Finance issue", "likelihood": "Low", "impact": "Medium"},
            )
            outsider_risk = client.post(
                f"/projects/{project['id']}/setup/risks-issues",
                headers=_auth_header(tokens[outsider["email"]]),
                json={"item_type": "Risk", "title": "Blocked risk", "likelihood": "Low", "impact": "Low"},
            )
            team_file = client.post(
                f"/projects/{project['id']}/files",
                headers=_auth_header(tokens[team["email"]]),
                data={"setup_document_type": "Proposal"},
                files={"file": ("team.pdf", b"team document", "application/pdf")},
            )
            finance_file = client.post(
                f"/projects/{project['id']}/files",
                headers=_auth_header(tokens[finance["email"]]),
                data={"setup_document_type": "Baseline"},
                files={"file": ("finance.pdf", b"finance document", "application/pdf")},
            )
            outsider_file = client.post(
                f"/projects/{project['id']}/files",
                headers=_auth_header(tokens[outsider["email"]]),
                data={"setup_document_type": "Proposal"},
                files={"file": ("blocked.pdf", b"blocked", "application/pdf")},
            )

        assert team_risk.status_code == 201
        assert finance_risk.status_code == 201
        assert outsider_risk.status_code == 403
        assert team_file.status_code == 201
        assert finance_file.status_code == 201
        assert outsider_file.status_code == 403
        assert team_risk.json()["created_by"] == str(team["id"])
        assert finance_risk.json()["created_by"] == str(finance["id"])
        assert team_file.json()["uploaded_by"] == str(team["id"])
        assert finance_file.json()["uploaded_by"] == str(finance["id"])
    finally:
        database.close()
