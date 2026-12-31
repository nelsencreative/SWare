import { Module } from "@medusajs/framework/utils"
import SNodeModuleService, { SNODE_MODULE } from "./service"

export default Module(SNODE_MODULE, {
  service: SNodeModuleService,
})

export { SNODE_MODULE }
