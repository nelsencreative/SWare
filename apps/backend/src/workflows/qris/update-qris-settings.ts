import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { QRIS_MODULE } from "../../modules/qris/constants"
import type QrisModuleService from "../../modules/qris/service"

type UpdateQrisSettingsWorkflowInput = {
  payment_timeout_minutes: number
  default_qris_payload: string
}

const updateQrisSettingsStep = createStep(
  "update-qris-settings",
  async (input: UpdateQrisSettingsWorkflowInput, { container }) => {
    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    const settings = await qrisService.updateSettings(input)
    return new StepResponse(settings)
  }
)

export const updateQrisSettingsWorkflow = createWorkflow(
  "update-qris-settings",
  (input: UpdateQrisSettingsWorkflowInput) => {
    const settings = updateQrisSettingsStep(input)
    return new WorkflowResponse(settings)
  }
)
