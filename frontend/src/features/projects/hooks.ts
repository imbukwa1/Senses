import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { ApiError } from "@/features/auth/api";
import { useAuth } from "@/features/auth/hooks";

import {
  archiveProject,
  archivePhase,
  addPhaseMember,
  addProjectMember,
  addTaskSupporter,
  completePhase,
  createProjectSetupAssumptionConstraint,
  createProjectSetupCommunicationPlan,
  createProjectSetupDependency,
  createProjectSetupDeliverable,
  createProjectSetupMilestone,
  updateProjectSetupMilestone,
  deleteProjectSetupMilestone,
  createProjectSetupMonitoringReporting,
  createProjectSetupRiskIssue,
  updateProjectSetupRiskIssue,
  createProjectSetupResource,
  createProjectSetupStakeholder,
  createProjectSetupApproval,
  createProjectSetupChange,
  createProjectSetupSpecificInformation,
  createProjectSetupNote,
  createWorkspaceNativeResource,
  createWorkspaceFolder,
  createChecklistItem,
  createPhase,
  createProject,
  createTaskComment,
  createTask,
  deleteWorkspaceFolder,
  deleteWorkspaceNativeResource,
  downloadProjectFile,
  deleteProjectFile,
  downloadTaskFile,
  getChecklist,
  getProject,
  getProjectOverview,
  getProjectBudget,
  getProjectDashboard,
  getProjectSetup,
  getProjectSetupBudget,
  getWorkspaceNativeResource,
  getDocumentCollaborationSession,
  provisionSpreadsheetCollaborationSession,
  getWorkspaceContents,
  listAttention,
  listMyWork,
  listPhaseMembers,
  listProjectSetupAssumptionsConstraints,
  listProjectSetupCommunicationPlan,
  listProjectSetupDependencies,
  listProjectSetupDeliverables,
  listProjectSetupMilestones,
  listProjectSetupMonitoringReporting,
  listProjectSetupRisksIssues,
  listProjectSetupResources,
  listProjectSetupStakeholders,
  listProjectSetupApprovals,
  listProjectSetupChanges,
  listProjectSetupSpecificInformation,
  listProjectSetupNotes,
  listProjectSetupDocumentCategories,
  updateProjectSetupDocumentCategory,
  listProjectFiles,
  listProjectMembers,
  listProjects,
  listAllProjects,
  listTaskComments,
  listUnreadCommentNotifications,
  markTaskCommentsRead,
  listTaskFiles,
  listTasks,
  listTaskSupporters,
  removePhaseMember,
  removeProjectMember,
  removeChecklistItem,
  removeTaskSupporter,
  reorderPhases,
  setChecklistItemCompletion,
  setCurrentPhase,
  updateChecklistItem,
  updateWorkspaceNativeResourceContent,
  updateWorkspaceNativeResourceTaskLink,
  updateWorkspaceFolder,
  updatePhase,
  updatePhaseBudget,
  updateProject,
  updateProjectBudget,
  updateProjectSetupBudget,
  listProjectMilestoneFinance,
  updateProjectMilestoneFinance,
  updateProjectWorkPlanFinance,
  updateProjectSetupDetails,
  createProjectSetupWorkPlanEntry,
  updateProjectSetupWorkPlanEntry,
  deleteProjectSetupWorkPlanEntry,
  updateProjectSetupSection,
  updateTask,
  updateTaskStatus,
  renameWorkspaceNativeResource,
  moveWorkspaceNativeResource,
  moveWorkspaceFile,
  uploadTaskFile,
  uploadProjectFile,
} from "./api";
import type {
  PhaseBudgetMutationPayload,
  DashboardPhase,
  PhaseMutationPayload,
  ProjectBudgetMutationPayload,
  ProjectSetupAssumptionConstraintPayload,
  ProjectSetupBudgetPayload,
  ProjectSetupCommunicationPlanPayload,
  ProjectSetupDependencyPayload,
  ProjectSetupDeliverablePayload,
  ProjectSetupMilestonePayload,
  ProjectSetupMonitoringReportingPayload,
  ProjectSetupRiskIssuePayload,
  ProjectSetupResourcePayload,
  ProjectSetupStakeholderPayload,
  ProjectMutationPayload,
  ProjectSetupDetailsPayload,
  ProjectSetupDetailsSection,
  ProjectSetupWorkPlanEntryPayload,
  ProjectSetupSectionStatusPayload,
  Task,
  TaskFile,
  TaskMutationPayload,
  WorkspaceNativeResourceContentPayload,
  WorkspaceNativeResourceMovePayload,
  WorkspaceNativeResourceMutationPayload,
  WorkspaceNativeResourceRenamePayload,
  WorkspaceNativeResourceTaskLinkPayload,
  WorkspaceResourceKind,
  WorkspaceFolderMutationPayload,
  ProjectSetupDocumentCategory,
  ProjectOverview,
  ProjectMilestoneFinancePayload,
} from "./types";

export const projectsQueryKey = ["projects", "list"] as const;
export const allProjectsQueryKey = ["projects", "all"] as const;
export const attentionQueryKey = ["attention", "list"] as const;
export const myWorkQueryKey = ["my-work", "list"] as const;
export const projectQueryKey = (projectId: string) => ["projects", projectId] as const;
export const projectOverviewQueryKey = (projectId: string) => ["projects", projectId, "overview"] as const;
export const projectBudgetQueryKey = (projectId: string) => ["projects", projectId, "budget"] as const;
export const projectMilestoneFinanceQueryKey = (projectId: string) => ["projects", projectId, "finance", "milestones"] as const;
export const projectFilesQueryKey = (projectId: string) => ["projects", projectId, "files"] as const;
export const projectDashboardQueryKey = (projectId: string) => ["projects", projectId, "dashboard"] as const;
export const projectSetupQueryKey = (projectId: string) => ["projects", projectId, "setup"] as const;
export const projectSetupWorkPlanEntriesQueryKey = (projectId: string) => ["projects", projectId, "setup", "work-plan", "entries"] as const;
export const projectSetupBudgetQueryKey = (projectId: string) => ["projects", projectId, "setup", "budget"] as const;
export const projectSetupMilestonesQueryKey = (projectId: string) => ["projects", projectId, "setup", "milestones"] as const;
export const projectSetupDeliverablesQueryKey = (projectId: string) => ["projects", projectId, "setup", "deliverables"] as const;
export const projectSetupResourcesQueryKey = (projectId: string) => ["projects", projectId, "setup", "resources"] as const;
export const projectSetupRisksIssuesQueryKey = (projectId: string) => ["projects", projectId, "setup", "risks-issues"] as const;
export const projectSetupAssumptionsConstraintsQueryKey = (projectId: string) => ["projects", projectId, "setup", "assumptions-constraints"] as const;
export const projectSetupDependenciesQueryKey = (projectId: string) => ["projects", projectId, "setup", "dependencies"] as const;
export const projectSetupStakeholdersQueryKey = (projectId: string) => ["projects", projectId, "setup", "stakeholders"] as const;
export const projectSetupCommunicationPlanQueryKey = (projectId: string) => ["projects", projectId, "setup", "communication-plan"] as const;
export const projectSetupMonitoringReportingQueryKey = (projectId: string) => ["projects", projectId, "setup", "monitoring-reporting"] as const;
export const projectSetupApprovalsQueryKey = (projectId: string) => ["projects", projectId, "setup", "approvals"] as const;
export const projectSetupChangesQueryKey = (projectId: string) => ["projects", projectId, "setup", "changes"] as const;
export const projectSetupSpecificInformationQueryKey = (projectId: string) => ["projects", projectId, "setup", "project-specific-information"] as const;
export const projectSetupNotesQueryKey = (projectId: string) => ["projects", projectId, "setup", "notes"] as const;
export const projectSetupDocumentCategoriesQueryKey = (projectId: string) => ["projects", projectId, "setup", "document-categories"] as const;
export const workspaceContentsQueryKey = (projectId: string, folderId: string | null) => ["projects", projectId, "workspace", folderId ?? "root"] as const;
export const workspaceNativeResourceQueryKey = (projectId: string, kind: WorkspaceResourceKind, resourceId: string) =>
  ["projects", projectId, "workspace", kind, resourceId] as const;
export const documentCollaborationSessionQueryKey = (projectId: string, documentId: string) =>
  ["projects", projectId, "collaboration", "documents", documentId] as const;
export const spreadsheetCollaborationSessionQueryKey = (projectId: string, spreadsheetId: string) =>
  ["projects", projectId, "collaboration", "spreadsheets", spreadsheetId] as const;
export const projectMembersQueryKey = (projectId: string) => ["projects", projectId, "members"] as const;
export const phaseMembersQueryKey = (projectId: string, phaseId: string) => ["projects", projectId, "phases", phaseId, "members"] as const;
export const tasksQueryKey = (projectId: string, phaseId: string) => ["projects", projectId, "phases", phaseId, "tasks"] as const;
export const taskSupportersQueryKey = (projectId: string, phaseId: string, taskId: string) =>
  ["projects", projectId, "phases", phaseId, "tasks", taskId, "supporters"] as const;
export const checklistQueryKey = (projectId: string, phaseId: string, taskId: string) =>
  ["projects", projectId, "phases", phaseId, "tasks", taskId, "checklist"] as const;
export const taskCommentsQueryKey = (projectId: string, phaseId: string, taskId: string) =>
  ["projects", projectId, "phases", phaseId, "tasks", taskId, "comments"] as const;
export const unreadCommentNotificationsQueryKey = ["comment-notifications", "unread"] as const;
export const taskFilesQueryKey = (projectId: string, phaseId: string, taskId: string) =>
  ["projects", projectId, "phases", phaseId, "tasks", taskId, "files"] as const;

export function useProjectsQuery() {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectsQueryKey,
    queryFn: () => listProjects(token ?? ""),
    enabled: status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useAllProjectsQuery(enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: allProjectsQueryKey,
    queryFn: () => listAllProjects(token ?? ""),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useAttentionQuery() {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: attentionQueryKey,
    queryFn: () => listAttention(requireToken(token)),
    enabled: status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useMyWorkQuery() {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: myWorkQueryKey,
    queryFn: () => listMyWork(requireToken(token)),
    enabled: status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useCreateProjectMutation() {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectMutationPayload) => createProject(requireToken(token), payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        logout();
      }
    },
  });
}

export function useProjectQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectQueryKey(projectId),
    queryFn: () => getProject(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectOverviewQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery<ProjectOverview>({
    queryKey: projectOverviewQueryKey(projectId),
    queryFn: () => getProjectOverview(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectDashboardQuery(projectId: string) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectDashboardQueryKey(projectId),
    queryFn: () => getProjectDashboard(requireToken(token), projectId),
    enabled: status === "authenticated" && Boolean(token),
    retry: (failureCount, error) => error instanceof ApiError && [500, 502, 503, 504].includes(error.status) && failureCount < 2,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupQueryKey(projectId),
    queryFn: () => getProjectSetup(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupBudgetQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupBudgetQueryKey(projectId),
    queryFn: () => getProjectSetupBudget(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupMilestonesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupMilestonesQueryKey(projectId),
    queryFn: () => listProjectSetupMilestones(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupDeliverablesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupDeliverablesQueryKey(projectId),
    queryFn: () => listProjectSetupDeliverables(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupResourcesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupResourcesQueryKey(projectId),
    queryFn: () => listProjectSetupResources(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupRisksIssuesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupRisksIssuesQueryKey(projectId),
    queryFn: () => listProjectSetupRisksIssues(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupAssumptionsConstraintsQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupAssumptionsConstraintsQueryKey(projectId),
    queryFn: () => listProjectSetupAssumptionsConstraints(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupDependenciesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupDependenciesQueryKey(projectId),
    queryFn: () => listProjectSetupDependencies(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupStakeholdersQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupStakeholdersQueryKey(projectId),
    queryFn: () => listProjectSetupStakeholders(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupCommunicationPlanQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupCommunicationPlanQueryKey(projectId),
    queryFn: () => listProjectSetupCommunicationPlan(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectSetupMonitoringReportingQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectSetupMonitoringReportingQueryKey(projectId),
    queryFn: () => listProjectSetupMonitoringReporting(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

function useSetupListQuery<T>(enabled: boolean, queryKey: readonly string[], queryFn: (token: string) => Promise<T>) {
  const { logout, status, token } = useAuth();
  const query = useQuery({ queryKey, queryFn: () => queryFn(requireToken(token)), enabled: enabled && status === "authenticated" && Boolean(token), retry: false });
  useEffect(() => { if (query.error instanceof ApiError && query.error.status === 401) logout(); }, [logout, query.error]);
  return query;
}

export function useProjectSetupApprovalsQuery(projectId: string, enabled = true) { return useSetupListQuery(enabled, projectSetupApprovalsQueryKey(projectId), (token) => listProjectSetupApprovals(token, projectId)); }
export function useProjectSetupChangesQuery(projectId: string, enabled = true) { return useSetupListQuery(enabled, projectSetupChangesQueryKey(projectId), (token) => listProjectSetupChanges(token, projectId)); }
export function useProjectSetupSpecificInformationQuery(projectId: string, enabled = true) { return useSetupListQuery(enabled, projectSetupSpecificInformationQueryKey(projectId), (token) => listProjectSetupSpecificInformation(token, projectId)); }
export function useProjectSetupNotesQuery(projectId: string, enabled = true) { return useSetupListQuery(enabled, projectSetupNotesQueryKey(projectId), (token) => listProjectSetupNotes(token, projectId)); }
export function useProjectSetupDocumentCategoriesQuery(projectId: string, enabled = true) { return useSetupListQuery(enabled, projectSetupDocumentCategoriesQueryKey(projectId), (token) => listProjectSetupDocumentCategories(token, projectId)); }

export function useProjectBudgetQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectBudgetQueryKey(projectId),
    queryFn: () => getProjectBudget(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectMilestoneFinanceQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectMilestoneFinanceQueryKey(projectId),
    queryFn: () => listProjectMilestoneFinance(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });
  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) logout();
  }, [logout, query.error]);
  return query;
}

export function useProjectFilesQuery(projectId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: projectFilesQueryKey(projectId),
    queryFn: () => listProjectFiles(requireToken(token), projectId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useDownloadProjectFileMutation(projectId: string) {
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (fileId: string) => downloadProjectFile(requireToken(token), projectId, fileId),
    onError: authFailureHandler(logout),
  });
}

export function useUploadProjectFileMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: ({ file, phaseId, taskId, setupDocumentType }: { file: File; phaseId: string | null; taskId: string | null; setupDocumentType: NonNullable<TaskFile["setup_document_type"]> }) =>
      uploadProjectFile(requireToken(token), projectId, phaseId, taskId, file, setupDocumentType),
    onSuccess: () => {
      invalidateWorkspaceQueries(queryClient, projectId);
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useDeleteProjectFileMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: (fileId: string) => deleteProjectFile(requireToken(token), projectId, fileId),
    onSuccess: () => { invalidateWorkspaceQueries(queryClient, projectId); void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}

export function useWorkspaceContentsQuery(projectId: string, folderId: string | null) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: workspaceContentsQueryKey(projectId, folderId),
    queryFn: () => getWorkspaceContents(requireToken(token), projectId, folderId),
    enabled: status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useWorkspaceFolderTreeQuery(projectId: string) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: ["projects", projectId, "workspace", "folder-tree"],
    queryFn: async () => {
      const authToken = requireToken(token);
      const folders: Awaited<ReturnType<typeof getWorkspaceContents>>["folders"] = [];
      const visit = async (folderId: string | null) => {
        const contents = await getWorkspaceContents(authToken, projectId, folderId);
        folders.push(...contents.folders);
        await Promise.all(contents.folders.map((folder) => visit(folder.id)));
      };
      await visit(null);
      return folders;
    },
    enabled: status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useCreateWorkspaceFolderMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: WorkspaceFolderMutationPayload) => createWorkspaceFolder(requireToken(token), projectId, payload),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdateWorkspaceFolderMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ folderId, payload }: { folderId: string; payload: WorkspaceFolderMutationPayload }) =>
      updateWorkspaceFolder(requireToken(token), projectId, folderId, payload),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useDeleteWorkspaceFolderMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (folderId: string) => deleteWorkspaceFolder(requireToken(token), projectId, folderId),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useMoveWorkspaceFileMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ fileId, folderId }: { fileId: string; folderId: string | null }) =>
      moveWorkspaceFile(requireToken(token), projectId, fileId, { folder_id: folderId }),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useWorkspaceNativeResourceQuery(projectId: string, kind: WorkspaceResourceKind, resourceId: string | null) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: workspaceNativeResourceQueryKey(projectId, kind, resourceId ?? "missing"),
    queryFn: () => getWorkspaceNativeResource(requireToken(token), projectId, kind, resourceId ?? ""),
    enabled: status === "authenticated" && Boolean(token) && Boolean(resourceId),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useDocumentCollaborationSessionQuery(projectId: string, documentId: string | null) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: documentCollaborationSessionQueryKey(projectId, documentId ?? "missing"),
    queryFn: () => getDocumentCollaborationSession(requireToken(token), projectId, documentId ?? ""),
    enabled: status === "authenticated" && Boolean(token) && Boolean(documentId),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useSpreadsheetCollaborationSessionQuery(projectId: string, spreadsheetId: string | null) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: spreadsheetCollaborationSessionQueryKey(projectId, spreadsheetId ?? "missing"),
    queryFn: () => provisionSpreadsheetCollaborationSession(requireToken(token), projectId, spreadsheetId ?? ""),
    enabled: status === "authenticated" && Boolean(token) && Boolean(spreadsheetId),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useCreateWorkspaceNativeResourceMutation(projectId: string, kind: WorkspaceResourceKind) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: WorkspaceNativeResourceMutationPayload) => createWorkspaceNativeResource(requireToken(token), projectId, kind, payload),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdateWorkspaceNativeResourceContentMutation(projectId: string, kind: WorkspaceResourceKind, resourceId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: WorkspaceNativeResourceContentPayload) =>
      updateWorkspaceNativeResourceContent(requireToken(token), projectId, kind, resourceId, payload),
    onSuccess: (resource) => {
      queryClient.setQueryData(workspaceNativeResourceQueryKey(projectId, kind, resourceId), resource);
      invalidateWorkspaceQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useRenameWorkspaceNativeResourceMutation(projectId: string, kind: WorkspaceResourceKind) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ resourceId, payload }: { resourceId: string; payload: WorkspaceNativeResourceRenamePayload }) =>
      renameWorkspaceNativeResource(requireToken(token), projectId, kind, resourceId, payload),
    onSuccess: (resource) => {
      queryClient.setQueryData(workspaceNativeResourceQueryKey(projectId, kind, resource.id), resource);
      invalidateWorkspaceQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useMoveWorkspaceNativeResourceMutation(projectId: string, kind: WorkspaceResourceKind) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ resourceId, payload }: { resourceId: string; payload: WorkspaceNativeResourceMovePayload }) =>
      moveWorkspaceNativeResource(requireToken(token), projectId, kind, resourceId, payload),
    onSuccess: (resource) => {
      queryClient.setQueryData(workspaceNativeResourceQueryKey(projectId, kind, resource.id), resource);
      invalidateWorkspaceQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateWorkspaceNativeResourceTaskLinkMutation(projectId: string, kind: WorkspaceResourceKind) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ resourceId, payload }: { resourceId: string; payload: WorkspaceNativeResourceTaskLinkPayload }) =>
      updateWorkspaceNativeResourceTaskLink(requireToken(token), projectId, kind, resourceId, payload),
    onSuccess: (resource) => {
      queryClient.setQueryData(workspaceNativeResourceQueryKey(projectId, kind, resource.id), resource);
      invalidateWorkspaceQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useDeleteWorkspaceNativeResourceMutation(projectId: string, kind: WorkspaceResourceKind) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (resourceId: string) => deleteWorkspaceNativeResource(requireToken(token), projectId, kind, resourceId),
    onSuccess: () => invalidateWorkspaceQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectBudgetMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectBudgetMutationPayload) => updateProjectBudget(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectBudgetQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectMilestoneFinanceMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: ({ milestoneId, payload }: { milestoneId: string; payload: ProjectMilestoneFinancePayload }) =>
      updateProjectMilestoneFinance(requireToken(token), projectId, milestoneId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectMilestoneFinanceQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectBudgetQueryKey(projectId) });
      invalidateProjectDashboardQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectWorkPlanFinanceMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: ({ entryId, payload }: { entryId: string; payload: ProjectMilestoneFinancePayload }) => updateProjectWorkPlanFinance(requireToken(token), projectId, entryId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectMilestoneFinanceQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectBudgetQueryKey(projectId) });
      invalidateProjectDashboardQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupSectionMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ sectionKey, payload }: { sectionKey: string; payload: ProjectSetupSectionStatusPayload }) =>
      updateProjectSetupSection(requireToken(token), projectId, sectionKey, payload),
    onSuccess: (setup) => {
      queryClient.setQueryData(projectSetupQueryKey(projectId), setup);
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupDetailsMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ section, payload }: { section: ProjectSetupDetailsSection; payload: ProjectSetupDetailsPayload }) =>
      updateProjectSetupDetails(requireToken(token), projectId, section, payload),
    onSuccess: (setup) => {
      queryClient.setQueryData(projectSetupQueryKey(projectId), setup);
      void queryClient.invalidateQueries({ queryKey: projectQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupWorkPlanEntryMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: (payload: ProjectSetupWorkPlanEntryPayload) => createProjectSetupWorkPlanEntry(requireToken(token), projectId, payload),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupWorkPlanEntryMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: ({ entryId, payload }: { entryId: string; payload: ProjectSetupWorkPlanEntryPayload }) => updateProjectSetupWorkPlanEntry(requireToken(token), projectId, entryId, payload),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}

export function useDeleteProjectSetupWorkPlanEntryMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: (entryId: string) => deleteProjectSetupWorkPlanEntry(requireToken(token), projectId, entryId),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupBudgetMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupBudgetPayload) => updateProjectSetupBudget(requireToken(token), projectId, payload),
    onSuccess: (setup) => {
      queryClient.setQueryData(projectSetupQueryKey(projectId), setup);
      void queryClient.invalidateQueries({ queryKey: projectSetupBudgetQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectBudgetQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupMilestoneMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupMilestonePayload) => createProjectSetupMilestone(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupMilestonesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupMilestoneMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ milestoneId, payload }: { milestoneId: string; payload: ProjectSetupMilestonePayload }) =>
      updateProjectSetupMilestone(requireToken(token), projectId, milestoneId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupMilestonesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useDeleteProjectSetupMilestoneMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (milestoneId: string) => deleteProjectSetupMilestone(requireToken(token), projectId, milestoneId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupMilestonesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupDeliverableMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupDeliverablePayload) => createProjectSetupDeliverable(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupDeliverablesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: ["projects", projectId, "phases"] });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupResourceMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupResourcePayload) => createProjectSetupResource(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupResourcesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupRiskIssueMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupRiskIssuePayload) => createProjectSetupRiskIssue(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupRisksIssuesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectSetupRiskIssueMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ riskIssueId, payload }: { riskIssueId: string; payload: ProjectSetupRiskIssuePayload }) =>
      updateProjectSetupRiskIssue(requireToken(token), projectId, riskIssueId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupRisksIssuesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupAssumptionConstraintMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupAssumptionConstraintPayload) => createProjectSetupAssumptionConstraint(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupAssumptionsConstraintsQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupDependencyMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupDependencyPayload) => createProjectSetupDependency(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupDependenciesQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupStakeholderMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupStakeholderPayload) => createProjectSetupStakeholder(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupStakeholdersQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupCommunicationPlanMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupCommunicationPlanPayload) => createProjectSetupCommunicationPlan(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupCommunicationPlanQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreateProjectSetupMonitoringReportingMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectSetupMonitoringReportingPayload) => createProjectSetupMonitoringReporting(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectSetupMonitoringReportingQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

function useSetupCreateMutation<TPayload>(projectId: string, mutate: (token: string, projectId: string, payload: TPayload) => Promise<unknown>, queryKey: readonly string[]) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();
  return useMutation({
    mutationFn: (payload: TPayload) => mutate(requireToken(token), projectId, payload),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey }); void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}
export function useCreateProjectSetupApprovalMutation(projectId: string) { return useSetupCreateMutation(projectId, createProjectSetupApproval, projectSetupApprovalsQueryKey(projectId)); }
export function useCreateProjectSetupChangeMutation(projectId: string) { return useSetupCreateMutation(projectId, createProjectSetupChange, projectSetupChangesQueryKey(projectId)); }
export function useCreateProjectSetupSpecificInformationMutation(projectId: string) { return useSetupCreateMutation(projectId, createProjectSetupSpecificInformation, projectSetupSpecificInformationQueryKey(projectId)); }
export function useCreateProjectSetupNoteMutation(projectId: string) { return useSetupCreateMutation(projectId, createProjectSetupNote, projectSetupNotesQueryKey(projectId)); }
export function useUpdateProjectSetupDocumentCategoryMutation(projectId: string) {
  const queryClient = useQueryClient(); const { logout, token } = useAuth();
  return useMutation({
    mutationFn: ({ category, status }: { category: string; status: ProjectSetupDocumentCategory["status"] }) => updateProjectSetupDocumentCategory(requireToken(token), projectId, category, status),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: projectSetupDocumentCategoriesQueryKey(projectId) }); },
    onError: authFailureHandler(logout),
  });
}

export function useUpdatePhaseBudgetMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ phaseId, payload }: { phaseId: string; payload: PhaseBudgetMutationPayload }) =>
      updatePhaseBudget(requireToken(token), projectId, phaseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectBudgetQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: attentionQueryKey });
      invalidateProjectDashboardQueries(queryClient, projectId);
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateProjectMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: ProjectMutationPayload) => updateProject(requireToken(token), projectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
      void queryClient.invalidateQueries({ queryKey: ["projects", projectId] });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        logout();
      }
    },
  });
}

export function useArchiveProjectMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: () => archiveProject(requireToken(token), projectId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
      void queryClient.invalidateQueries({ queryKey: projectQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useCreatePhaseMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: PhaseMutationPayload) => createPhase(requireToken(token), projectId, payload),
    onSuccess: () => invalidateProjectDashboardQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdatePhaseMutation(projectId: string, phaseId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: PhaseMutationPayload) => updatePhase(requireToken(token), projectId, phaseId, payload),
    onSuccess: () => invalidateProjectDashboardQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useReorderPhasesMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (phaseIds: string[]) => reorderPhases(requireToken(token), projectId, phaseIds),
    onSuccess: () => invalidateProjectDashboardQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useArchivePhaseMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (phaseId: string) => archivePhase(requireToken(token), projectId, phaseId),
    onSuccess: () => invalidateProjectDashboardQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useCompletePhaseMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (phaseId: string) => completePhase(requireToken(token), projectId, phaseId),
    onSuccess: () => invalidateProjectDashboardQueries(queryClient, projectId),
    onError: authFailureHandler(logout),
  });
}

export function useSetCurrentPhaseMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (phaseId: string | null) => setCurrentPhase(requireToken(token), projectId, phaseId),
    onSuccess: () => {
      invalidateProjectDashboardQueries(queryClient, projectId);
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
    },
    onError: authFailureHandler(logout),
  });
}

export function useTasksQuery(projectId: string, phaseId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: tasksQueryKey(projectId, phaseId),
    queryFn: () => listTasks(requireToken(token), projectId, phaseId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useProjectTaskOptionsQuery(projectId: string, phases: DashboardPhase[], enabled = true) {
  const { logout, status, token } = useAuth();
  const queries = useQueries({
    queries: phases.map((phase) => ({
      queryKey: tasksQueryKey(projectId, phase.id),
      queryFn: () => listTasks(requireToken(token), projectId, phase.id),
      enabled: enabled && status === "authenticated" && Boolean(token),
      retry: false,
    })),
  });
  const error = queries.find((query) => query.error)?.error ?? null;
  const data = useMemo(
    () => phases.flatMap((phase, index) => (queries[index].data ?? []).map((task) => ({ task, phaseName: phase.name }))),
    [phases, queries],
  );

  useEffect(() => {
    if (queries.some((query) => query.error instanceof ApiError && query.error.status === 401)) {
      logout();
    }
  }, [logout, queries]);

  return {
    data,
    error,
    isError: queries.some((query) => query.isError),
    isLoading: queries.some((query) => query.isLoading),
  };
}

export function useTaskSupportersQuery(projectId: string, phaseId: string, taskId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: taskSupportersQueryKey(projectId, phaseId, taskId),
    queryFn: () => listTaskSupporters(requireToken(token), projectId, phaseId, taskId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useCreateTaskMutation(projectId: string, phaseId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: async ({ payload, supporterIds }: { payload: TaskMutationPayload; supporterIds: string[] }) => {
      const authToken = requireToken(token);
      const task = await createTask(authToken, projectId, phaseId, payload);
      await Promise.all(uniqueIds(supporterIds).map((userId) => addTaskSupporter(authToken, projectId, phaseId, task.id, userId)));
      return task;
    },
    onSuccess: () => invalidateTaskQueries(queryClient, projectId, phaseId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdateTaskMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: async ({
      currentSupporterIds,
      payload,
      supporterIds,
      taskIdOverride,
    }: {
      payload: TaskMutationPayload;
      supporterIds: string[];
      currentSupporterIds: string[];
      taskIdOverride?: string;
    }) => {
      const authToken = requireToken(token);
      const targetTaskId = taskIdOverride ?? taskId;
      const task = await updateTask(authToken, projectId, phaseId, targetTaskId, payload);
      const desiredIds = uniqueIds(supporterIds);
      const currentIds = uniqueIds(currentSupporterIds);
      const toAdd = desiredIds.filter((userId) => !currentIds.includes(userId));
      const toRemove = currentIds.filter((userId) => !desiredIds.includes(userId));

      await Promise.all(toAdd.map((userId) => addTaskSupporter(authToken, projectId, phaseId, targetTaskId, userId)));
      await Promise.all(toRemove.map((userId) => removeTaskSupporter(authToken, projectId, phaseId, targetTaskId, userId)));
      return task;
    },
    onSuccess: () => {
      invalidateTaskQueries(queryClient, projectId, phaseId);
      void queryClient.invalidateQueries({ queryKey: taskSupportersQueryKey(projectId, phaseId, taskId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useUpdateTaskStatusMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (nextStatus: Task["status"]) => updateTaskStatus(requireToken(token), projectId, phaseId, taskId, nextStatus),
    onSuccess: () => invalidateTaskQueries(queryClient, projectId, phaseId),
    onError: authFailureHandler(logout),
  });
}

export function useChecklistQuery(projectId: string, phaseId: string, taskId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: checklistQueryKey(projectId, phaseId, taskId),
    queryFn: () => getChecklist(requireToken(token), projectId, phaseId, taskId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useCreateChecklistItemMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: { description: string; is_completed: boolean; display_order: number }) =>
      createChecklistItem(requireToken(token), projectId, phaseId, taskId, payload),
    onSuccess: () => invalidateChecklistQueries(queryClient, projectId, phaseId, taskId),
    onError: authFailureHandler(logout),
  });
}

export function useUpdateChecklistItemMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ itemId, description }: { itemId: string; description: string }) =>
      updateChecklistItem(requireToken(token), projectId, phaseId, taskId, itemId, { description }),
    onSuccess: () => invalidateChecklistQueries(queryClient, projectId, phaseId, taskId),
    onError: authFailureHandler(logout),
  });
}

export function useSetChecklistItemCompletionMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ itemId, isCompleted }: { itemId: string; isCompleted: boolean }) =>
      setChecklistItemCompletion(requireToken(token), projectId, phaseId, taskId, itemId, isCompleted),
    onSuccess: () => invalidateChecklistQueries(queryClient, projectId, phaseId, taskId),
    onError: authFailureHandler(logout),
  });
}

export function useRemoveChecklistItemMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (itemId: string) => removeChecklistItem(requireToken(token), projectId, phaseId, taskId, itemId),
    onSuccess: () => invalidateChecklistQueries(queryClient, projectId, phaseId, taskId),
    onError: authFailureHandler(logout),
  });
}

export function useTaskCommentsQuery(projectId: string, phaseId: string, taskId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: taskCommentsQueryKey(projectId, phaseId, taskId),
    queryFn: () => listTaskComments(requireToken(token), projectId, phaseId, taskId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useUnreadCommentNotificationsQuery(enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({ queryKey: unreadCommentNotificationsQueryKey, queryFn: () => listUnreadCommentNotifications(requireToken(token)), enabled: enabled && status === "authenticated" && Boolean(token), retry: false, refetchInterval: 30_000 });
  useEffect(() => { if (query.error instanceof ApiError && query.error.status === 401) logout(); }, [logout, query.error]);
  return query;
}

export function useMarkTaskCommentsReadMutation(projectId: string, taskId: string) {
  const queryClient = useQueryClient(); const { logout, token } = useAuth();
  return useMutation({ mutationFn: () => markTaskCommentsRead(requireToken(token), projectId, taskId), onSuccess: () => { void queryClient.invalidateQueries({ queryKey: unreadCommentNotificationsQueryKey }); }, onError: authFailureHandler(logout) });
}

export function useMarkCommentThreadReadMutation() {
  const queryClient = useQueryClient(); const { logout, token } = useAuth();
  return useMutation({ mutationFn: ({ projectId, taskId }: { projectId: string; taskId: string }) => markTaskCommentsRead(requireToken(token), projectId, taskId), onSuccess: () => { void queryClient.invalidateQueries({ queryKey: unreadCommentNotificationsQueryKey }); }, onError: authFailureHandler(logout) });
}

export function useCreateTaskCommentMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (payload: { comment: string; mentioned_user_ids?: string[] }) => createTaskComment(requireToken(token), projectId, phaseId, taskId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskCommentsQueryKey(projectId, phaseId, taskId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useTaskFilesQuery(projectId: string, phaseId: string, taskId: string, enabled = true) {
  const { logout, status, token } = useAuth();
  const query = useQuery({
    queryKey: taskFilesQueryKey(projectId, phaseId, taskId),
    queryFn: () => listTaskFiles(requireToken(token), projectId, phaseId, taskId),
    enabled: enabled && status === "authenticated" && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useUploadTaskFileMutation(projectId: string, phaseId: string, taskId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({
      file,
      fileCategory = "work_submission",
      taskIdOverride,
      setupDocumentType,
    }: {
      file: File;
      fileCategory?: TaskFile["file_category"];
      taskIdOverride?: string;
      setupDocumentType?: TaskFile["setup_document_type"];
    }) => uploadTaskFile(requireToken(token), projectId, phaseId, taskIdOverride ?? taskId, file, fileCategory, setupDocumentType),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: taskFilesQueryKey(projectId, phaseId, variables.taskIdOverride ?? taskId) });
      invalidateWorkspaceQueries(queryClient, projectId);
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useDownloadTaskFileMutation(projectId: string, phaseId: string, taskId: string) {
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (fileId: string) => downloadTaskFile(requireToken(token), projectId, phaseId, taskId, fileId),
    onError: authFailureHandler(logout),
  });
}

function invalidateProjectDashboardQueries(queryClient: ReturnType<typeof useQueryClient>, projectId: string) {
  void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
  void queryClient.invalidateQueries({ queryKey: projectQueryKey(projectId) });
  void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
}

function invalidateWorkspaceQueries(queryClient: ReturnType<typeof useQueryClient>, projectId: string) {
  void queryClient.invalidateQueries({ queryKey: ["projects", projectId, "workspace"] });
  void queryClient.invalidateQueries({ queryKey: projectFilesQueryKey(projectId) });
}

function invalidateTaskQueries(queryClient: ReturnType<typeof useQueryClient>, projectId: string, phaseId: string) {
  void queryClient.invalidateQueries({ queryKey: tasksQueryKey(projectId, phaseId) });
  void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
  void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
}

function invalidateChecklistQueries(queryClient: ReturnType<typeof useQueryClient>, projectId: string, phaseId: string, taskId: string) {
  void queryClient.invalidateQueries({ queryKey: checklistQueryKey(projectId, phaseId, taskId) });
  void queryClient.invalidateQueries({ queryKey: tasksQueryKey(projectId, phaseId) });
  void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
  void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
}

function authFailureHandler(logout: () => void) {
  return (error: Error) => {
    if (error instanceof ApiError && error.status === 401) {
      logout();
    }
  };
}

export function useProjectMembersQuery(projectId: string, enabled: boolean) {
  const { logout, token } = useAuth();
  const query = useQuery({
    queryKey: projectMembersQueryKey(projectId),
    queryFn: () => listProjectMembers(requireToken(token), projectId),
    enabled: enabled && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useAddProjectMemberMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: ({ role, userId }: { userId: string; role?: "PM" | "Team Member" | "Finance" }) =>
      addProjectMember(requireToken(token), projectId, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectMembersQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
      void queryClient.invalidateQueries({ queryKey: projectQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useRemoveProjectMemberMutation(projectId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (userId: string) => removeProjectMember(requireToken(token), projectId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectMembersQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectsQueryKey });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        logout();
      }
    },
  });
}

export function usePhaseMembersQuery(projectId: string, phaseId: string, enabled: boolean) {
  const { logout, token } = useAuth();
  const query = useQuery({
    queryKey: phaseMembersQueryKey(projectId, phaseId),
    queryFn: () => listPhaseMembers(requireToken(token), projectId, phaseId),
    enabled: enabled && Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [logout, query.error]);

  return query;
}

export function useAddPhaseMemberMutation(projectId: string, phaseId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (userId: string) => addPhaseMember(requireToken(token), projectId, phaseId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: phaseMembersQueryKey(projectId, phaseId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

export function useRemovePhaseMemberMutation(projectId: string, phaseId: string) {
  const queryClient = useQueryClient();
  const { logout, token } = useAuth();

  return useMutation({
    mutationFn: (userId: string) => removePhaseMember(requireToken(token), projectId, phaseId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: phaseMembersQueryKey(projectId, phaseId) });
      void queryClient.invalidateQueries({ queryKey: projectSetupQueryKey(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectDashboardQueryKey(projectId) });
    },
    onError: authFailureHandler(logout),
  });
}

function requireToken(token: string | null) {
  if (!token) {
    throw new ApiError("Authentication is required.", 401);
  }

  return token;
}

function uniqueIds(ids: string[]) {
  return [...new Set(ids.filter(Boolean))];
}
