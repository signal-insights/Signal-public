import {defineConfig} from '@playwright/test'
import {basePath} from './scripts/base-path.mjs'
export default defineConfig({
 testDir:'./e2e',
 testMatch:'**/*.spec.js',
 workers:1,
 reporter:'list',
 use:{browserName:'chromium',baseURL:'http://127.0.0.1:4175'+basePath,viewport:{width:1440,height:1000}},
 webServer:{
  command:'node scripts/e2e-server.mjs',
  url:'http://127.0.0.1:4175'+basePath,
  reuseExistingServer:false,
  timeout:30000,
  gracefulShutdown:{signal:'SIGTERM',timeout:5000}
 }
})
