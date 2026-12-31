import { MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import AgentModuleService, {
  AGENT_MODULE,
  type AgentSettingsRecord,
} from "../../modules/agent/service"

const agentService = (container: {
  resolve: <T>(key: string) => T
}) => container.resolve<AgentModuleService>(AGENT_MODULE)

const updateAgentSettingsStep = createStep(
  "update-agent-settings",
  async (
    input: { id: string; changes: Record<string, unknown> },
    { container }
  ) => {
    const service = agentService(container)
    const before = (await service.retrieveAgentSetting(
      input.id
    )) as AgentSettingsRecord
    const updated = await service.updateAgentSettings({
      id: input.id,
      ...input.changes,
    } as never)
    return new StepResponse(updated, { id: input.id, before })
  },
  async (
    compensation: { id: string; before: Record<string, unknown> } | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = agentService(container)
    const { id, created_at, updated_at, ...rest } = compensation.before
    void id
    void created_at
    void updated_at
    await service.updateAgentSettings({
      id: compensation.id,
      ...rest,
    } as never)
  }
)

export const updateAgentSettingsWorkflow = createWorkflow(
  "update-agent-settings",
  (input: { id: string; changes: Record<string, unknown> }) => {
    const result = updateAgentSettingsStep(input)
    return new WorkflowResponse(result)
  }
)

const createAgentSkillStep = createStep(
  "create-agent-skill",
  async (
    input: {
      name: string
      title: string
      description: string | null
      content: string
      sort_order: number
      is_active: boolean
    },
    { container }
  ) => {
    const service = agentService(container)
    const existing = await service.findSkillByName(input.name)
    if (existing) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        `Skill "${input.name}" sudah ada.`
      )
    }
    const created = (await service.createAgentSkills(
      input as never
    )) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (id: string | undefined, { container }) => {
    if (!id) return
    const service = agentService(container)
    await service.deleteAgentSkills([id])
  }
)

export const createAgentSkillWorkflow = createWorkflow(
  "create-agent-skill",
  (input: {
    name: string
    title: string
    description: string | null
    content: string
    sort_order: number
    is_active: boolean
  }) => {
    const result = createAgentSkillStep(input)
    return new WorkflowResponse(result)
  }
)

const updateAgentSkillStep = createStep(
  "update-agent-skill",
  async (
    input: {
      id: string
      changes: {
        name?: string
        title?: string
        description?: string | null
        content?: string
        is_active?: boolean
      }
    },
    { container }
  ) => {
    const service = agentService(container)
    const before = await service.retrieveAgentSkill(input.id)
    const updated = await service.updateAgentSkills({
      id: input.id,
      ...input.changes,
    } as never)
    return new StepResponse(updated, { id: input.id, before })
  },
  async (
    compensation: { id: string; before: Record<string, unknown> } | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = agentService(container)
    const { id, created_at, updated_at, ...rest } = compensation.before
    void id
    void created_at
    void updated_at
    await service.updateAgentSkills({
      id: compensation.id,
      ...rest,
    } as never)
  }
)

export const updateAgentSkillWorkflow = createWorkflow(
  "update-agent-skill",
  (input: {
    id: string
    changes: {
      name?: string
      title?: string
      description?: string | null
      content?: string
      is_active?: boolean
    }
  }) => {
    const result = updateAgentSkillStep(input)
    return new WorkflowResponse(result)
  }
)

const deleteAgentSkillStep = createStep(
  "delete-agent-skill",
  async (input: { id: string }, { container }) => {
    const service = agentService(container)
    const before = await service.retrieveAgentSkill(input.id)
    await service.deleteAgentSkills([input.id])
    return new StepResponse(true, before)
  },
  async (before: Record<string, unknown> | undefined, { container }) => {
    if (!before) return
    const service = agentService(container)
    await service.createAgentSkills(before as never)
  }
)

export const deleteAgentSkillWorkflow = createWorkflow(
  "delete-agent-skill",
  (input: { id: string }) => {
    const result = deleteAgentSkillStep(input)
    return new WorkflowResponse(result)
  }
)

const createAgentSessionStep = createStep(
  "create-agent-session",
  async (input: { title: string }, { container }) => {
    const service = agentService(container)
    const created = (await service.createAgentSessions(
      input as never
    )) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (id: string | undefined, { container }) => {
    if (!id) return
    const service = agentService(container)
    await service.deleteAgentSessions([id])
  }
)

export const createAgentSessionWorkflow = createWorkflow(
  "create-agent-session",
  (input: { title: string }) => {
    const result = createAgentSessionStep(input)
    return new WorkflowResponse(result)
  }
)

const deleteAgentSessionStep = createStep(
  "delete-agent-session",
  async (input: { id: string }, { container }) => {
    const service = agentService(container)
    const session = await service.retrieveAgentSession(input.id)
    const messages = await service.listAgentMessages({
      session_id: input.id,
    })
    await service.deleteSessionWithMessages(input.id)
    return new StepResponse(true, { session, messages })
  },
  async (
    compensation:
      | { session: Record<string, unknown>; messages: Array<Record<string, unknown>> }
      | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = agentService(container)
    await service.createAgentSessions(compensation.session as never)
    if (compensation.messages.length) {
      await service.createAgentMessages(compensation.messages as never)
    }
  }
)

export const deleteAgentSessionWorkflow = createWorkflow(
  "delete-agent-session",
  (input: { id: string }) => {
    const result = deleteAgentSessionStep(input)
    return new WorkflowResponse(result)
  }
)

const createAgentMessageStep = createStep(
  "create-agent-message",
  async (
    input: {
      session_id: string
      role: "user" | "assistant"
      content: string
      skills?: string[] | null
      actions?: Array<{ label: string; path: string }> | null
    },
    { container }
  ) => {
    const service = agentService(container)
    const created = (await service.createAgentMessages(
      input as never
    )) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (id: string | undefined, { container }) => {
    if (!id) return
    const service = agentService(container)
    await service.deleteAgentMessages([id])
  }
)

export const createAgentMessageWorkflow = createWorkflow(
  "create-agent-message",
  (input: {
    session_id: string
    role: "user" | "assistant"
    content: string
    skills?: string[] | null
    actions?: Array<{ label: string; path: string }> | null
  }) => {
    const result = createAgentMessageStep(input)
    return new WorkflowResponse(result)
  }
)

const createMonitoringReportStep = createStep(
  "create-monitoring-report",
  async (
    input: {
      event_type: string
      severity: "critical" | "warning" | "info"
      title: string
      message: string
      payload?: Record<string, unknown> | null
      source?: string | null
    },
    { container }
  ) => {
    const service = agentService(container)
    const created = (await service.createMonitoringReports(
      input as never
    )) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (id: string | undefined, { container }) => {
    if (!id) return
    const service = agentService(container)
    await service.deleteMonitoringReports([id])
  }
)

export const createMonitoringReportWorkflow = createWorkflow(
  "create-monitoring-report",
  (input: {
    event_type: string
    severity: "critical" | "warning" | "info"
    title: string
    message: string
    payload?: Record<string, unknown> | null
    source?: string | null
  }) => {
    const result = createMonitoringReportStep(input)
    return new WorkflowResponse(result)
  }
)
