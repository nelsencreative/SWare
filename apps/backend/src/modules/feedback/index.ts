import { Module } from "@medusajs/framework/utils"
import FeedbackModuleService, { FEEDBACK_MODULE } from "./service"

export default Module(FEEDBACK_MODULE, {
  service: FeedbackModuleService,
})

export { FEEDBACK_MODULE }
