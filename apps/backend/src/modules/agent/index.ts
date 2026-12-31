import { Module } from "@medusajs/framework/utils"
import AgentModuleService, { AGENT_MODULE } from "./service"

export default Module(AGENT_MODULE, {
  service: AgentModuleService,
})

export { AGENT_MODULE }
