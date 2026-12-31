import { Module } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "./constants"
import QrisModuleService from "./service"

export default Module(QRIS_MODULE, {
  service: QrisModuleService,
})

export { QRIS_MODULE }
