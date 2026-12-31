import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  },
  modules: [
    {
      resolve: "./src/modules/qris",
    },
    {
      resolve: "./src/modules/cloud",
    },
    {
      resolve: "./src/modules/hub",
    },
    {
      resolve: "./src/modules/feedback",
    },
    {
      resolve: "./src/modules/agent",
    },
    {
      resolve: "./src/modules/snode",
    },
  ],
})
