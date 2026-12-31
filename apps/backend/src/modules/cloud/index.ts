import { Module } from "@medusajs/framework/utils"
import CloudModuleService, { CLOUD_MODULE } from "./service"

export default Module(CLOUD_MODULE, {
  service: CloudModuleService,
})

export { CLOUD_MODULE }
