import { Module } from "@medusajs/framework/utils"
import HubModuleService, { HUB_MODULE } from "./service"

export default Module(HUB_MODULE, {
  service: HubModuleService,
})

export { HUB_MODULE }
