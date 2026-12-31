import { MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import FeedbackModuleService, {
  FEEDBACK_MODULE,
  type TestimonialRecord,
} from "../../modules/feedback/service"

const requireFeedbackService = (container: {
  resolve: <T>(key: string) => T
}) => container.resolve<FeedbackModuleService>(FEEDBACK_MODULE)

type ReplyCompensation = {
  testimonial_id: string
  before: Pick<
    TestimonialRecord,
    "admin_reply" | "admin_reply_by" | "admin_reply_at"
  >
}

const replyTestimonialStep = createStep(
  "reply-testimonial",
  async (
    input: { id: string; reply: string | null; admin_name: string | null },
    { container }
  ) => {
    const service = requireFeedbackService(container)
    const before = (await service.retrieveTestimonial(
      input.id
    )) as TestimonialRecord

    const updated = (await service.updateTestimonials({
      id: input.id,
      admin_reply: input.reply,
      admin_reply_by: input.reply ? input.admin_name : null,
      admin_reply_at: input.reply ? new Date() : null,
    } as never)) as TestimonialRecord

    return new StepResponse(updated, {
      testimonial_id: input.id,
      before: {
        admin_reply: before.admin_reply,
        admin_reply_by: before.admin_reply_by,
        admin_reply_at: before.admin_reply_at,
      },
    } satisfies ReplyCompensation)
  },
  async (
    compensation: ReplyCompensation | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = requireFeedbackService(container)
    await service.updateTestimonials({
      id: compensation.testimonial_id,
      ...compensation.before,
    } as never)
  }
)

export const replyTestimonialWorkflow = createWorkflow(
  "reply-testimonial",
  (input: { id: string; reply: string | null; admin_name: string | null }) => {
    const result = replyTestimonialStep(input)
    return new WorkflowResponse(result)
  }
)

type CreateTestimonialInput = {
  order_id: string
  customer_id: string | null
  customer_name: string
  rating: number
  message: string
}

const createTestimonialStep = createStep(
  "create-testimonial",
  async (input: CreateTestimonialInput, { container }) => {
    const service = requireFeedbackService(container)
    const existing = await service.getTestimonialByOrder(input.order_id)
    if (existing) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "Testimoni untuk pesanan ini sudah pernah dikirim."
      )
    }
    const created = (await service.createTestimonials(
      input as never
    )) as TestimonialRecord
    return new StepResponse(created, created.id)
  },
  async (testimonialId: string | undefined, { container }) => {
    if (!testimonialId) return
    const service = requireFeedbackService(container)
    await service.deleteTestimonials([testimonialId])
  }
)

export const createTestimonialWorkflow = createWorkflow(
  "create-testimonial",
  (input: CreateTestimonialInput) => {
    const result = createTestimonialStep(input)
    return new WorkflowResponse(result)
  }
)

const deleteTestimonialStep = createStep(
  "delete-testimonial",
  async (input: { id: string }, { container }) => {
    const service = requireFeedbackService(container)
    const before = (await service.retrieveTestimonial(
      input.id
    )) as TestimonialRecord
    await service.deleteTestimonials([input.id])
    return new StepResponse(true, before)
  },
  async (before: TestimonialRecord | undefined, { container }) => {
    if (!before) return
    const service = requireFeedbackService(container)
    const { id, created_at, updated_at, ...data } = before
    void id
    void created_at
    void updated_at
    await service.createTestimonials(before as never)
    void data
  }
)

export const deleteTestimonialWorkflow = createWorkflow(
  "delete-testimonial",
  (input: { id: string }) => {
    const result = deleteTestimonialStep(input)
    return new WorkflowResponse(result)
  }
)

type CreateReportInput = {
  order_id: string | null
  customer_id: string | null
  customer_name: string
  message: string
  source: string | null
}

const createReportStep = createStep(
  "create-report",
  async (input: CreateReportInput, { container }) => {
    const service = requireFeedbackService(container)
    const created = (await service.createHelpReports({
      ...input,
      status: "pending",
    } as never)) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (reportId: string | undefined, { container }) => {
    if (!reportId) return
    const service = requireFeedbackService(container)
    await service.deleteHelpReports([reportId])
  }
)

export const createHelpReportWorkflow = createWorkflow(
  "create-help-report",
  (input: CreateReportInput) => {
    const result = createReportStep(input)
    return new WorkflowResponse(result)
  }
)

const updateReportStatusStep = createStep(
  "update-report-status",
  async (
    input: {
      id: string
      status: "pending" | "confirmed" | "completed"
    },
    { container }
  ) => {
    const service = requireFeedbackService(container)
    const before = (await service.retrieveHelpReport(input.id)) as {
      status: "pending" | "confirmed" | "completed"
    }
    const updated = await service.updateHelpReports({
      id: input.id,
      status: input.status,
    } as never)
    return new StepResponse(updated, {
      id: input.id,
      previous_status: before.status,
    })
  },
  async (
    compensation: { id: string; previous_status: string } | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = requireFeedbackService(container)
    await service.updateHelpReports({
      id: compensation.id,
      status: compensation.previous_status,
    } as never)
  }
)

export const updateHelpReportStatusWorkflow = createWorkflow(
  "update-help-report-status",
  (input: {
    id: string
    status: "pending" | "confirmed" | "completed"
  }) => {
    const result = updateReportStatusStep(input)
    return new WorkflowResponse(result)
  }
)

const createQuickReplyStep = createStep(
  "create-quick-reply",
  async (
    input: { kind: string; title: string; content: string },
    { container }
  ) => {
    const service = requireFeedbackService(container)
    const existing = await service.listQuickRepliesByKind(input.kind)
    const nextOrder = existing.reduce(
      (max, item) => Math.max(max, Number(item.sort_order ?? 0)),
      -1
    ) + 1
    const created = (await service.createQuickReplies({
      ...input,
      sort_order: nextOrder,
    } as never)) as { id: string }
    return new StepResponse(created, created.id)
  },
  async (id: string | undefined, { container }) => {
    if (!id) return
    const service = requireFeedbackService(container)
    await service.deleteQuickReplies([id])
  }
)

export const createQuickReplyWorkflow = createWorkflow(
  "create-quick-reply",
  (input: { kind: string; title: string; content: string }) => {
    const result = createQuickReplyStep(input)
    return new WorkflowResponse(result)
  }
)

const updateQuickReplyStep = createStep(
  "update-quick-reply",
  async (
    input: { id: string; title: string; content: string },
    { container }
  ) => {
    const service = requireFeedbackService(container)
    const before = (await service.retrieveQuickReply(input.id)) as {
      title: string
      content: string
    }
    const updated = await service.updateQuickReplies({
      id: input.id,
      title: input.title,
      content: input.content,
    } as never)
    return new StepResponse(updated, {
      id: input.id,
      title: before.title,
      content: before.content,
    })
  },
  async (
    compensation: { id: string; title: string; content: string } | undefined,
    { container }
  ) => {
    if (!compensation) return
    const service = requireFeedbackService(container)
    await service.updateQuickReplies({
      id: compensation.id,
      title: compensation.title,
      content: compensation.content,
    } as never)
  }
)

export const updateQuickReplyWorkflow = createWorkflow(
  "update-quick-reply",
  (input: { id: string; title: string; content: string }) => {
    const result = updateQuickReplyStep(input)
    return new WorkflowResponse(result)
  }
)

const deleteQuickReplyStep = createStep(
  "delete-quick-reply",
  async (input: { id: string }, { container }) => {
    const service = requireFeedbackService(container)
    const before = await service.retrieveQuickReply(input.id)
    await service.deleteQuickReplies([input.id])
    return new StepResponse(true, before)
  },
  async (before: Record<string, unknown> | undefined, { container }) => {
    if (!before) return
    const service = requireFeedbackService(container)
    await service.createQuickReplies(before as never)
  }
)

export const deleteQuickReplyWorkflow = createWorkflow(
  "delete-quick-reply",
  (input: { id: string }) => {
    const result = deleteQuickReplyStep(input)
    return new WorkflowResponse(result)
  }
)

const reorderQuickRepliesStep = createStep(
  "reorder-quick-replies",
  async (input: { kind: string; ids: string[] }, { container }) => {
    const service = requireFeedbackService(container)
    const before = await service.listQuickRepliesByKind(input.kind)
    const byId = new Map(before.map((item) => [item.id, item]))
    for (const id of input.ids) {
      if (!byId.has(id)) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Daftar urutan Quick Replies tidak valid."
        )
      }
    }
    for (let index = 0; index < input.ids.length; index++) {
      await service.updateQuickReplies({
        id: input.ids[index],
        sort_order: index,
      } as never)
    }
    const updated = await service.listQuickRepliesByKind(input.kind)
    return new StepResponse(updated, before)
  },
  async (before: Array<{ id: string; sort_order: number }> | undefined, { container }) => {
    if (!before?.length) return
    const service = requireFeedbackService(container)
    for (const item of before) {
      await service.updateQuickReplies({
        id: item.id,
        sort_order: item.sort_order,
      } as never)
    }
  }
)

export const reorderQuickRepliesWorkflow = createWorkflow(
  "reorder-quick-replies",
  (input: { kind: string; ids: string[] }) => {
    const result = reorderQuickRepliesStep(input)
    return new WorkflowResponse(result)
  }
)