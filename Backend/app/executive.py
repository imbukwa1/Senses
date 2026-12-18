from datetime import date, datetime, timedelta
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field

from app.access import require_executive_management
from app.auth import AuthenticatedUser
from app.db import DatabaseSession, Row
from app.dependencies import get_authenticated_db_session


router = APIRouter(prefix="/executive", tags=["executive"])


class ExecutiveFinancialSummary(BaseModel):
    currency: str
    approved: Decimal
    actual_spend: Decimal
    remaining: Decimal
    utilisation_pct: Decimal = Field(description="Actual spend divided by approved budget, multiplied by 100.")
    commitments: Decimal | None = None
    forecast_expenditure: Decimal | None = None
    funds_received: Decimal | None = None
    funding_balance: Decimal | None = None
    budget_variance: Decimal | None = None
    forecast_end_balance: Decimal | None = None


class ExecutivePortfolioProject(BaseModel):
    id: UUID
    code: str
    name: str
    description: str
    status: str
    health: str
    priority: str | None
    project_lead_id: UUID
    project_lead_name: str
    funder_partner: str | None
    department: str | None = None
    start_date: date
    end_date: date
    currency: str
    approved: Decimal
    actual_spend: Decimal
    remaining: Decimal
    utilisation_pct: Decimal
    delivery_progress_pct: Decimal
    milestones_due: int
    milestones_overdue: int
    updated_at: datetime


class ExecutivePortfolioResponse(BaseModel):
    items: list[ExecutivePortfolioProject]
    page: int
    page_size: int
    total: int


class ExecutiveOverviewResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    portfolio: dict[str, int]
    delivery_progress: dict[str, object]
    milestone_performance: dict[str, object]
    risks: dict[str, object]
    requiring_attention: int
    management_attention: dict[str, object]
    financial_summary: list[ExecutiveFinancialSummary]
    top_at_risk_projects: list[dict[str, object]]


class ExecutiveAttentionAlert(BaseModel):
    id: str
    rule_type: str
    severity: str
    what_happened: str
    project_id: UUID
    project_code: str
    project_name: str
    why_it_matters: str
    responsible_person: str
    required_action: str
    intervention_required: bool
    detected_at: datetime
    last_updated: datetime


class ExecutiveAttentionResponse(BaseModel):
    items: list[ExecutiveAttentionAlert]
    total: int
    thresholds: dict[str, object]
    unsupported_rule_types: list[dict[str, str]]


class ExecutiveProjectDetailResponse(BaseModel):
    project: ExecutivePortfolioProject
    phases: list[dict[str, object]]
    milestones: list[dict[str, object]]
    risks: list[dict[str, object]]
    financial_summary: ExecutiveFinancialSummary
    workspace: dict[str, str]


@router.get("/overview", response_model=ExecutiveOverviewResponse)
def get_executive_overview(
    period_start: date | None = Query(default=None),
    period_end: date | None = Query(default=None),
    search: str | None = Query(default=None),
    portfolio_scope: str = Query(default="all", alias="portfolio", pattern="^(all|active|completed)$"),
    status: str | None = Query(default=None),
    lead: UUID | None = Query(default=None),
    priority: str | None = Query(default=None),
    health: str | None = Query(default=None),
    funder_partner: str | None = Query(default=None),
    _current_user: AuthenticatedUser = Depends(require_executive_management),
    session: DatabaseSession = Depends(get_authenticated_db_session),
) -> ExecutiveOverviewResponse:
    start, end = _reporting_period(period_start, period_end)
    project_filter, filter_params = _overview_project_filter(portfolio_scope, status, lead, priority, health, funder_partner, period_start, period_end, search)
    portfolio = session.fetch_one(
        f"""
        {project_filter}
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status = 'Active') AS active,
          COUNT(*) FILTER (WHERE status = 'Completed') AS completed,
          COUNT(*) FILTER (WHERE status = 'On Hold') AS on_hold
        FROM projects
        WHERE projects.archived_at IS NULL AND projects.id IN (SELECT id FROM eligible_projects)
        """
        , filter_params
    )
    delivery = session.fetch_one(
        f"""
        {project_filter}
        SELECT
          COUNT(tasks.id) AS total_tasks,
          COALESCE(AVG(CASE
            WHEN tasks.status = 'Completed' THEN 100
            WHEN tasks.status = 'In Progress' THEN 50
            ELSE 0
          END), 0) AS progress_pct
        FROM projects
        LEFT JOIN phases ON phases.project_id = projects.id AND phases.archived_at IS NULL
        LEFT JOIN tasks ON tasks.phase_id = phases.id
        WHERE projects.archived_at IS NULL AND projects.id IN (SELECT id FROM eligible_projects)
        """
        , filter_params
    )
    milestones = session.fetch_one(
        f"""
        {project_filter}, actuals AS (
          SELECT milestone_id, MIN(actual_date) AS actual_date
          FROM project_milestone_actual_dates
          GROUP BY milestone_id
        )
        SELECT
          COUNT(*) FILTER (WHERE target_date BETWEEN %s AND %s) AS due_in_period,
          COUNT(*) FILTER (
            WHERE project_milestones.status = 'Complete'
              AND target_date BETWEEN %s AND %s
              AND COALESCE(actuals.actual_date, project_milestones.actual_date) <= target_date
          ) AS completed_on_time,
          COUNT(*) FILTER (WHERE target_date < CURRENT_DATE AND project_milestones.status <> 'Complete') AS overdue,
          COUNT(*) FILTER (WHERE target_date BETWEEN %s AND %s AND project_milestones.status = 'Complete') AS completed_in_period
        FROM project_milestones
        JOIN projects ON projects.id = project_milestones.project_id
        LEFT JOIN actuals ON actuals.milestone_id = project_milestones.id
        WHERE projects.archived_at IS NULL AND projects.id IN (SELECT id FROM eligible_projects)
        """,
        (*filter_params, start, end, start, end, start, end),
    )
    risks = session.fetch_one(
        f"""
        {project_filter}
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE project_risks_issues.status NOT IN ('Mitigated', 'Closed')) AS open,
          COUNT(*) FILTER (WHERE project_risks_issues.status NOT IN ('Mitigated', 'Closed') AND project_risks_issues.likelihood = 'High') AS high_likelihood,
          COUNT(*) FILTER (WHERE project_risks_issues.status NOT IN ('Mitigated', 'Closed') AND project_risks_issues.impact = 'High') AS high_impact,
          COUNT(*) FILTER (WHERE project_risks_issues.status NOT IN ('Mitigated', 'Closed') AND project_risks_issues.likelihood = 'High' AND project_risks_issues.impact = 'High') AS high_severity
        FROM project_risks_issues
        JOIN projects ON projects.id = project_risks_issues.project_id
        WHERE projects.archived_at IS NULL AND projects.id IN (SELECT id FROM eligible_projects)
        """
        , filter_params
    )
    financial = session.fetch_all(_financial_summary_query(f"AND projects.id IN (SELECT id FROM eligible_projects)", group_by_project=False, project_filter=project_filter), filter_params)
    at_risk = session.fetch_all(
        f"""
        {project_filter}, spend AS (
          SELECT project_id, COALESCE(SUM(actual_spend), 0) AS actual_spend
          FROM project_milestone_finance
          GROUP BY project_id
        ), risk AS (
          SELECT project_id,
            COUNT(*) FILTER (WHERE status NOT IN ('Mitigated', 'Closed') AND (likelihood = 'High' OR impact = 'High')) AS high_risks
          FROM project_risks_issues
          GROUP BY project_id
        ), overdue AS (
          SELECT project_id, COUNT(*) AS overdue_milestones
          FROM project_milestones
          WHERE target_date < CURRENT_DATE AND status <> 'Complete'
          GROUP BY project_id
        )
        SELECT projects.id, projects.code, projects.name, project_health.health,
          users.name AS project_lead_name, projects.status, projects.updated_at,
          COUNT(*) OVER () AS attention_count,
          ARRAY_REMOVE(ARRAY[
            CASE WHEN project_health.health IN ('At Risk', 'Delayed') THEN 'Project health is ' || project_health.health END,
            CASE WHEN COALESCE(risk.high_risks, 0) > 0 THEN COALESCE(risk.high_risks, 0) || ' high-severity open risk(s)' END,
            CASE WHEN COALESCE(overdue.overdue_milestones, 0) > 0 THEN COALESCE(overdue.overdue_milestones, 0) || ' overdue milestone(s)' END,
            CASE WHEN COALESCE(spend.actual_spend, 0) > projects.budget_allocated THEN 'Actual spend exceeds approved budget' END
          ], NULL) AS flag_reasons
        FROM projects
        JOIN project_health ON project_health.id = projects.id
        JOIN users ON users.id = projects.project_lead_id
        LEFT JOIN spend ON spend.project_id = projects.id
        LEFT JOIN risk ON risk.project_id = projects.id
        LEFT JOIN overdue ON overdue.project_id = projects.id
        WHERE projects.archived_at IS NULL AND projects.id IN (SELECT id FROM eligible_projects)
          AND (
            project_health.health IN ('At Risk', 'Delayed')
            OR COALESCE(risk.high_risks, 0) > 0
            OR COALESCE(overdue.overdue_milestones, 0) > 0
            OR COALESCE(spend.actual_spend, 0) > projects.budget_allocated
          )
        ORDER BY COALESCE(risk.high_risks, 0) DESC, COALESCE(overdue.overdue_milestones, 0) DESC, projects.end_date
        LIMIT 5
        """,
        filter_params,
    )
    attention = _fetch_management_attention(
        session,
        project_filter,
        filter_params,
        end_date_days=30,
        low_progress_pct=Decimal("70"),
        stale_days=14,
    )
    due = int(milestones["due_in_period"] or 0)
    completed = int(milestones["completed_on_time"] or 0)
    return ExecutiveOverviewResponse(
        portfolio={key: int(portfolio[key] or 0) for key in ("total", "active", "completed", "on_hold")},
        delivery_progress={"progress_pct": delivery["progress_pct"], "total_tasks": int(delivery["total_tasks"] or 0), "aggregation": "Average task status progress: Completed 100, In Progress 50, all other statuses 0."},
        milestone_performance={"period_start": start, "period_end": end, "due_in_period": due, "completed_on_time": completed, "overdue": int(milestones["overdue"] or 0), "completion_rate_pct": Decimal(completed * 100 / due) if due else Decimal("0")},
        risks={key: int(risks[key] or 0) for key in ("total", "open", "high_likelihood", "high_impact", "high_severity")},
        requiring_attention=len(attention),
        management_attention={
            "total": len(attention),
            "intervention_required": sum(1 for alert in attention if alert["intervention_required"]),
            "critical": sum(1 for alert in attention if alert["severity"] == "critical"),
            "attention": sum(1 for alert in attention if alert["severity"] == "attention"),
        },
        financial_summary=[ExecutiveFinancialSummary(**row) for row in financial],
        top_at_risk_projects=[dict(row) for row in at_risk],
    )


@router.get("/attention", response_model=ExecutiveAttentionResponse)
def get_executive_attention(
    portfolio: str = Query(default="all", pattern="^(all|active|completed)$"),
    status: str | None = Query(default=None),
    lead: UUID | None = Query(default=None),
    priority: str | None = Query(default=None),
    health: str | None = Query(default=None),
    funder_partner: str | None = Query(default=None),
    period_start: date | None = Query(default=None),
    period_end: date | None = Query(default=None),
    severity: str | None = Query(default=None, pattern="^(critical|attention)$"),
    intervention_required: bool | None = Query(default=None),
    end_date_days: int = Query(default=30, ge=0, le=365),
    low_progress_pct: Decimal = Query(default=Decimal("70"), ge=0, le=100),
    stale_days: int = Query(default=14, ge=1, le=365),
    _current_user: AuthenticatedUser = Depends(require_executive_management),
    session: DatabaseSession = Depends(get_authenticated_db_session),
) -> ExecutiveAttentionResponse:
    project_filter, filter_params = _overview_project_filter(
        portfolio, status, lead, priority, health, funder_partner, period_start, period_end, None,
    )
    alerts = _fetch_management_attention(
        session,
        project_filter,
        filter_params,
        end_date_days=end_date_days,
        low_progress_pct=low_progress_pct,
        stale_days=stale_days,
        severity=severity,
        intervention_required=intervention_required,
    )
    return ExecutiveAttentionResponse(
        items=[ExecutiveAttentionAlert(**alert) for alert in alerts],
        total=len(alerts),
        thresholds={
            "end_date_days": end_date_days,
            "low_progress_pct": low_progress_pct,
            "stale_days": stale_days,
        },
        unsupported_rule_types=[
            {"rule_type": "funder_reporting_deadline", "reason": "No reporting-deadline table exists."},
            {"rule_type": "management_approval_blocker", "reason": "No approval-queue table exists."},
            {"rule_type": "resource_shortage", "reason": "No capacity/allocation table exists."},
        ],
    )


@router.get("/portfolio", response_model=ExecutivePortfolioResponse)
def list_executive_portfolio(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    search: str | None = Query(default=None),
    portfolio: str = Query(default="all", pattern="^(all|active|completed)$"),
    status: str | None = Query(default=None),
    lead: UUID | None = Query(default=None),
    priority: str | None = Query(default=None),
    health: str | None = Query(default=None),
    funder_partner: str | None = Query(default=None),
    reporting_start: date | None = Query(default=None),
    reporting_end: date | None = Query(default=None),
    sort_by: str = Query(default="end_date", pattern="^(name|code|status|priority|health|start_date|end_date|progress|approved|actual_spend|utilisation_pct)$"),
    sort_order: str = Query(default="asc", pattern="^(asc|desc)$"),
    _current_user: AuthenticatedUser = Depends(require_executive_management),
    session: DatabaseSession = Depends(get_authenticated_db_session),
) -> ExecutivePortfolioResponse:
    where, params = _portfolio_filters(search, portfolio, status, lead, priority, health, funder_partner, reporting_start, reporting_end)
    total = session.fetch_one(f"SELECT COUNT(*) AS total FROM project_health JOIN users ON users.id = project_health.project_lead_id WHERE {where}", params)["total"]
    rows = session.fetch_all(
        f"""
        SELECT project_health.id, project_health.code, project_health.name, project_health.description, project_health.status,
          project_health.health, project_health.priority, project_health.project_lead_id,
          users.name AS project_lead_name, project_health.funder_partner, NULL::text AS department,
          project_health.start_date, project_health.end_date, project_health.updated_at, projects.currency,
          projects.budget_allocated AS approved,
          COALESCE(finance.actual_spend, 0) AS actual_spend,
          projects.budget_allocated - COALESCE(finance.actual_spend, 0) AS remaining,
          CASE WHEN projects.budget_allocated > 0 THEN COALESCE(finance.actual_spend, 0) / projects.budget_allocated * 100 ELSE 0 END AS utilisation_pct,
          COALESCE(progress.progress_pct, 0) AS delivery_progress_pct,
          COALESCE(milestones.milestones_due, 0) AS milestones_due,
          COALESCE(milestones.milestones_overdue, 0) AS milestones_overdue
        FROM project_health
        JOIN projects ON projects.id = project_health.id
        JOIN users ON users.id = project_health.project_lead_id
        LEFT JOIN LATERAL (SELECT SUM(actual_spend) AS actual_spend FROM project_milestone_finance WHERE project_id = project_health.id) finance ON TRUE
        LEFT JOIN LATERAL (SELECT AVG(CASE WHEN tasks.status = 'Completed' THEN 100 WHEN tasks.status = 'In Progress' THEN 50 ELSE 0 END) AS progress_pct FROM phases JOIN tasks ON tasks.phase_id = phases.id WHERE phases.project_id = project_health.id AND phases.archived_at IS NULL) progress ON TRUE
        LEFT JOIN LATERAL (SELECT COUNT(*) FILTER (WHERE target_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30) AS milestones_due, COUNT(*) FILTER (WHERE target_date < CURRENT_DATE AND status <> 'Complete') AS milestones_overdue FROM project_milestones WHERE project_id = project_health.id) milestones ON TRUE
        WHERE {where}
        ORDER BY {_portfolio_order(sort_by, sort_order)}
        LIMIT %s OFFSET %s
        """,
        (*params, page_size, (page - 1) * page_size),
    )
    return ExecutivePortfolioResponse(items=[ExecutivePortfolioProject(**row) for row in rows], page=page, page_size=page_size, total=int(total))


@router.get("/portfolio/{project_id}", response_model=ExecutiveProjectDetailResponse)
def get_executive_project(
    project_id: UUID,
    _current_user: AuthenticatedUser = Depends(require_executive_management),
    session: DatabaseSession = Depends(get_authenticated_db_session),
) -> ExecutiveProjectDetailResponse:
    where, params = _portfolio_filters(None, "all", None, None, None, None, None, None, None, project_id)
    row = session.fetch_one(_portfolio_project_query(where), params)
    if row is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Project not found")
    phases = session.fetch_all(
        """
        SELECT phases.id, phases.name, phases.status, phases.start_date, phases.end_date,
          phases.budget_allocated, phases.budget_spent,
          COUNT(tasks.id) AS total_tasks,
          COUNT(tasks.id) FILTER (WHERE tasks.status = 'Completed') AS completed_tasks,
          COALESCE(AVG(CASE WHEN tasks.status = 'Completed' THEN 100 WHEN tasks.status = 'In Progress' THEN 50 ELSE 0 END), 0) AS progress_pct
        FROM phases
        LEFT JOIN tasks ON tasks.phase_id = phases.id
        WHERE phases.project_id = %s AND phases.archived_at IS NULL
        GROUP BY phases.id
        ORDER BY phases.display_order
        """,
        (project_id,),
    )
    milestones = session.fetch_all(
        """
        SELECT id, name, target_date, actual_date, status, phase_id,
          target_date < CURRENT_DATE AND status <> 'Complete' AS is_overdue,
          target_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30 AND status <> 'Complete' AS is_upcoming
        FROM project_milestones
        WHERE project_id = %s
        ORDER BY target_date NULLS LAST, name
        """,
        (project_id,),
    )
    risks = session.fetch_all(
        """
        SELECT risks.id, risks.item_type, risks.title, risks.likelihood, risks.impact, risks.status,
          risks.mitigation, risks.owner_id, owners.name AS owner_name, risks.updated_at
        FROM project_risks_issues AS risks
        LEFT JOIN users AS owners ON owners.id = risks.owner_id
        WHERE risks.project_id = %s
        ORDER BY risks.created_at DESC
        """,
        (project_id,),
    )
    finance = session.fetch_one(_financial_summary_query("AND projects.id = %s", group_by_project=True), (project_id,))
    return ExecutiveProjectDetailResponse(project=ExecutivePortfolioProject(**row), phases=[dict(x) for x in phases], milestones=[dict(x) for x in milestones], risks=[dict(x) for x in risks], financial_summary=ExecutiveFinancialSummary(**finance), workspace={"path": f"/projects/{project_id}/workspace", "project_id": str(project_id)})


def _fetch_management_attention(
    session: DatabaseSession,
    project_filter: str,
    filter_params: tuple[object, ...],
    *,
    end_date_days: int,
    low_progress_pct: Decimal,
    stale_days: int,
    severity: str | None = None,
    intervention_required: bool | None = None,
) -> list[Row]:
    query = f"""
    {project_filter},
    progress AS (
      SELECT phases.project_id,
        COALESCE(AVG(CASE WHEN tasks.status = 'Completed' THEN 100 WHEN tasks.status = 'In Progress' THEN 50 ELSE 0 END), 0) AS progress_pct
      FROM phases
      LEFT JOIN tasks ON tasks.phase_id = phases.id
      WHERE phases.archived_at IS NULL
      GROUP BY phases.project_id
    ),
    spend AS (
      SELECT project_id, COALESCE(SUM(actual_spend), 0) AS actual_spend
      FROM project_milestone_finance
      GROUP BY project_id
    ),
    latest_updates AS (
      SELECT projects.id,
        GREATEST(
          projects.updated_at,
          COALESCE((SELECT MAX(tasks.updated_at) FROM phases JOIN tasks ON tasks.phase_id = phases.id WHERE phases.project_id = projects.id), projects.updated_at),
          COALESCE((SELECT MAX(project_milestones.updated_at) FROM project_milestones WHERE project_milestones.project_id = projects.id), projects.updated_at)
        ) AS last_updated
      FROM projects
    ),
    alerts AS (
      SELECT
        'approaching_end_date:' || projects.id::text AS id,
        'approaching_end_date' AS rule_type,
        'attention' AS severity,
        'Project end date is ' || projects.end_date::text || ' and overall progress is ' || ROUND(COALESCE(progress.progress_pct, 0), 1)::text || '%%, below the ' || %s::text || '%% threshold.' AS what_happened,
        projects.id AS project_id, projects.code AS project_code, projects.name AS project_name,
        'Low progress near the planned end date increases the risk of delayed delivery.' AS why_it_matters,
        COALESCE(leads.name, 'Unassigned') AS responsible_person,
        'Confirm the recovery plan, remaining work, and revised delivery forecast.' AS required_action,
        FALSE AS intervention_required,
        CURRENT_TIMESTAMP AS detected_at,
        projects.updated_at AS last_updated
      FROM projects
      JOIN project_health ON project_health.id = projects.id
      LEFT JOIN users AS leads ON leads.id = projects.project_lead_id
      LEFT JOIN progress ON progress.project_id = projects.id
      WHERE projects.archived_at IS NULL
        AND projects.status <> 'Completed'
        AND projects.id IN (SELECT id FROM eligible_projects)
        AND projects.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + (%s * INTERVAL '1 day')
        AND COALESCE(progress.progress_pct, 0) < %s

      UNION ALL

      SELECT
        'overdue_milestone:' || milestones.id::text,
        'overdue_milestone',
        CASE WHEN CURRENT_DATE - milestones.target_date >= 30 THEN 'critical' ELSE 'attention' END,
        'Milestone "' || milestones.name || '" was due on ' || milestones.target_date::text || ' and has no completed actual date.',
        projects.id, projects.code, projects.name,
        'A missed milestone can delay dependent delivery work and reporting commitments.',
        COALESCE(responsible.name, leads.name, 'Unassigned'),
        'Review the milestone blocker, assign an owner, and record a recovery date.',
        CURRENT_DATE - milestones.target_date >= 30,
        CURRENT_TIMESTAMP,
        milestones.updated_at
      FROM project_milestones AS milestones
      JOIN projects ON projects.id = milestones.project_id
      JOIN project_health ON project_health.id = projects.id
      LEFT JOIN users AS leads ON leads.id = projects.project_lead_id
      LEFT JOIN users AS responsible ON responsible.id = milestones.responsible_user_id
      WHERE projects.archived_at IS NULL
        AND projects.status <> 'Completed'
        AND projects.id IN (SELECT id FROM eligible_projects)
        AND milestones.target_date < CURRENT_DATE
        AND milestones.status <> 'Complete'
        AND NOT EXISTS (SELECT 1 FROM project_milestone_actual_dates AS actuals WHERE actuals.milestone_id = milestones.id)
        AND milestones.actual_date IS NULL

      UNION ALL

      SELECT
        'budget_exceeded:' || projects.id::text,
        'budget_exceeded',
        'critical',
        'Actual spend (' || projects.currency || ' ' || ROUND(COALESCE(spend.actual_spend, 0), 2)::text || ') exceeded approved budget (' || projects.currency || ' ' || ROUND(projects.budget_allocated, 2)::text || ') by ' || projects.currency || ' ' || ROUND(COALESCE(spend.actual_spend, 0) - projects.budget_allocated, 2)::text || '.',
        projects.id, projects.code, projects.name,
        'Spending above the approved budget requires immediate financial control and management review.',
        COALESCE(leads.name, 'Unassigned'),
        'Review committed and actual expenditure and approve a corrective budget decision.',
        TRUE,
        CURRENT_TIMESTAMP,
        GREATEST(projects.updated_at, COALESCE((SELECT MAX(finance.updated_at) FROM project_milestone_finance AS finance WHERE finance.project_id = projects.id), projects.updated_at))
      FROM projects
      JOIN project_health ON project_health.id = projects.id
      LEFT JOIN users AS leads ON leads.id = projects.project_lead_id
      LEFT JOIN spend ON spend.project_id = projects.id
      WHERE projects.archived_at IS NULL
        AND projects.status <> 'Completed'
        AND projects.id IN (SELECT id FROM eligible_projects)
        AND COALESCE(spend.actual_spend, 0) > projects.budget_allocated

      UNION ALL

      SELECT
        'stale_update:' || projects.id::text,
        'stale_update',
        'attention',
        'No project, task, or milestone update has been recorded since ' || latest_updates.last_updated::date::text || '.',
        projects.id, projects.code, projects.name,
        'Without a recent update, management cannot reliably assess current delivery status or blockers.',
        COALESCE(leads.name, 'Unassigned'),
        'Request a current progress update covering delivery, risks, milestones, and next actions.',
        FALSE,
        CURRENT_TIMESTAMP,
        latest_updates.last_updated
      FROM projects
      JOIN project_health ON project_health.id = projects.id
      JOIN latest_updates ON latest_updates.id = projects.id
      LEFT JOIN users AS leads ON leads.id = projects.project_lead_id
      WHERE projects.archived_at IS NULL
        AND projects.status <> 'Completed'
        AND projects.id IN (SELECT id FROM eligible_projects)
        AND latest_updates.last_updated < CURRENT_TIMESTAMP - (%s * INTERVAL '1 day')

      UNION ALL

      SELECT
        'critical_risk:' || risks.id::text,
        'critical_risk',
        'critical',
        'Unresolved ' || lower(risks.item_type) || ' "' || risks.title || '" has ' || risks.likelihood || ' likelihood and ' || risks.impact || ' impact.',
        projects.id, projects.code, projects.name,
        'A high-severity unresolved risk or issue can materially affect delivery, safety, or outcomes.',
        COALESCE(owners.name, 'Unassigned'),
        'Assign or confirm the risk owner and agree an immediate mitigation or escalation decision.',
        TRUE,
        CURRENT_TIMESTAMP,
        risks.updated_at
      FROM project_risks_issues AS risks
      JOIN projects ON projects.id = risks.project_id
      JOIN project_health ON project_health.id = projects.id
      LEFT JOIN users AS owners ON owners.id = risks.owner_id
      WHERE projects.archived_at IS NULL
        AND projects.status <> 'Completed'
        AND projects.id IN (SELECT id FROM eligible_projects)
        AND risks.status NOT IN ('Mitigated', 'Closed')
        AND (risks.likelihood IN ('High', 'Critical') OR risks.impact IN ('High', 'Critical'))
    )
    SELECT *
    FROM alerts
    WHERE (%s::text IS NULL OR severity = %s::text)
      AND (%s::boolean IS NULL OR intervention_required = %s::boolean)
    ORDER BY intervention_required DESC, CASE WHEN severity = 'critical' THEN 0 ELSE 1 END, detected_at DESC, id
    """
    params = (*filter_params, low_progress_pct, end_date_days, low_progress_pct, stale_days, severity, severity, intervention_required, intervention_required)
    return session.fetch_all(query, params)


def _reporting_period(start: date | None, end: date | None) -> tuple[date, date]:
    today = date.today()
    return start or today.replace(day=1), end or (today.replace(day=1) + timedelta(days=32)).replace(day=1) - timedelta(days=1)


def _financial_summary_query(extra_where: str = "", *, group_by_project: bool = False, project_filter: str | None = None) -> str:
    group_by = "projects.id, projects.currency, projects.budget_allocated" if group_by_project else "projects.currency"
    approved = "projects.budget_allocated" if group_by_project else "SUM(projects.budget_allocated)"
    remaining = "projects.budget_allocated" if group_by_project else "SUM(projects.budget_allocated)"
    cte_prefix = f"{project_filter}," if project_filter else "WITH"
    return f"""
    {cte_prefix} spend AS (
      SELECT project_id, SUM(actual_spend) AS actual_spend
      FROM project_milestone_finance
      GROUP BY project_id
    )
    SELECT projects.currency, {approved} AS approved,
      COALESCE(SUM(spend.actual_spend), 0) AS actual_spend,
      {remaining} - COALESCE(SUM(spend.actual_spend), 0) AS remaining,
      CASE WHEN {approved} > 0 THEN COALESCE(SUM(spend.actual_spend), 0) / {approved} * 100 ELSE 0 END AS utilisation_pct,
      NULL::numeric AS commitments, NULL::numeric AS forecast_expenditure, NULL::numeric AS funds_received,
      NULL::numeric AS funding_balance, NULL::numeric AS budget_variance, NULL::numeric AS forecast_end_balance
    FROM projects LEFT JOIN spend ON spend.project_id = projects.id
    WHERE projects.archived_at IS NULL {extra_where}
    GROUP BY {group_by}
    """


def _financial_summary_params() -> tuple:
    return ()


def _overview_project_filter(
    portfolio: str,
    status: str | None,
    lead: UUID | None,
    priority: str | None,
    health: str | None,
    funder_partner: str | None,
    reporting_start: date | None,
    reporting_end: date | None,
    search: str | None,
) -> tuple[str, tuple[object, ...]]:
    clauses = ["project_health.archived_at IS NULL"]
    params: list[object] = []
    if portfolio == "active":
        clauses.append("project_health.status <> 'Completed'")
    elif portfolio == "completed":
        clauses.append("project_health.status = 'Completed'")
    for value, column in ((status, "project_health.status"), (priority, "project_health.priority"), (health, "project_health.health")):
        if value:
            clauses.append(f"{column} = %s")
            params.append(value)
    if lead:
        clauses.append("project_health.project_lead_id = %s")
        params.append(lead)
    if funder_partner:
        clauses.append("project_health.funder_partner ILIKE %s")
        params.append(f"%{funder_partner}%")
    if reporting_start:
        clauses.append("project_health.end_date >= %s")
        params.append(reporting_start)
    if reporting_end:
        clauses.append("project_health.start_date <= %s")
        params.append(reporting_end)
    if search:
        clauses.append("(project_health.name ILIKE %s OR project_health.code ILIKE %s)")
        params.extend((f"%{search}%", f"%{search}%"))
    return f"WITH eligible_projects AS (SELECT project_health.id FROM project_health WHERE {' AND '.join(clauses)})", tuple(params)


def _portfolio_filters(search, portfolio, status, lead, priority, health, funder_partner, reporting_start, reporting_end, project_id=None):
    clauses = ["project_health.archived_at IS NULL"]
    params = []
    if search:
        clauses.append("(project_health.name ILIKE %s OR project_health.code ILIKE %s)"); params.extend((f"%{search}%", f"%{search}%"))
    if portfolio == "active": clauses.append("project_health.status <> 'Completed'")
    if portfolio == "completed": clauses.append("project_health.status = 'Completed'")
    for value, column in ((status, "project_health.status"), (priority, "project_health.priority"), (health, "project_health.health")):
        if value: clauses.append(f"{column} = %s"); params.append(value)
    if lead: clauses.append("project_health.project_lead_id = %s"); params.append(lead)
    if funder_partner: clauses.append("project_health.funder_partner ILIKE %s"); params.append(f"%{funder_partner}%")
    if reporting_start: clauses.append("project_health.end_date >= %s"); params.append(reporting_start)
    if reporting_end: clauses.append("project_health.start_date <= %s"); params.append(reporting_end)
    if project_id: clauses.append("project_health.id = %s"); params.append(project_id)
    return " AND ".join(clauses), tuple(params)


def _portfolio_order(sort_by: str, sort_order: str) -> str:
    columns = {
        "name": "project_health.name",
        "code": "project_health.code",
        "status": "project_health.status",
        "priority": "project_health.priority",
        "health": "project_health.health",
        "start_date": "project_health.start_date",
        "end_date": "project_health.end_date",
        "progress": "COALESCE(progress.progress_pct, 0)",
        "approved": "projects.budget_allocated",
        "actual_spend": "COALESCE(finance.actual_spend, 0)",
        "utilisation_pct": "CASE WHEN projects.budget_allocated > 0 THEN COALESCE(finance.actual_spend, 0) / projects.budget_allocated ELSE 0 END",
    }
    direction = "DESC" if sort_order == "desc" else "ASC"
    return f"{columns[sort_by]} {direction}, project_health.name ASC"


def _portfolio_project_query(where: str) -> str:
    return f"""
    SELECT project_health.id, project_health.code, project_health.name, project_health.description, project_health.status, project_health.health,
      project_health.priority, project_health.project_lead_id, users.name AS project_lead_name, project_health.funder_partner, NULL::text AS department,
      project_health.start_date, project_health.end_date, project_health.updated_at, projects.currency, projects.budget_allocated AS approved,
      COALESCE(finance.actual_spend, 0) AS actual_spend, projects.budget_allocated - COALESCE(finance.actual_spend, 0) AS remaining,
      CASE WHEN projects.budget_allocated > 0 THEN COALESCE(finance.actual_spend, 0) / projects.budget_allocated * 100 ELSE 0 END AS utilisation_pct,
      COALESCE(progress.progress_pct, 0) AS delivery_progress_pct,
      COALESCE(milestones.milestones_due, 0) AS milestones_due,
      COALESCE(milestones.milestones_overdue, 0) AS milestones_overdue
    FROM project_health JOIN projects ON projects.id = project_health.id JOIN users ON users.id = project_health.project_lead_id
    LEFT JOIN LATERAL (SELECT SUM(actual_spend) AS actual_spend FROM project_milestone_finance WHERE project_id = project_health.id) finance ON TRUE
    LEFT JOIN LATERAL (SELECT AVG(CASE WHEN tasks.status = 'Completed' THEN 100 WHEN tasks.status = 'In Progress' THEN 50 ELSE 0 END) AS progress_pct FROM phases JOIN tasks ON tasks.phase_id = phases.id WHERE phases.project_id = project_health.id AND phases.archived_at IS NULL) progress ON TRUE
    LEFT JOIN LATERAL (SELECT COUNT(*) FILTER (WHERE target_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30) AS milestones_due, COUNT(*) FILTER (WHERE target_date < CURRENT_DATE AND status <> 'Complete') AS milestones_overdue FROM project_milestones WHERE project_id = project_health.id) milestones ON TRUE
    WHERE {where}
    """
