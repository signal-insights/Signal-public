import {build,preview} from 'vite'
import {basePath} from './base-path.mjs'
import {mockOrigin,demoEmail,demoPassword} from '../e2e/fixtures.js'

const outDir=process.env.SIGNAL_E2E_OUT_DIR
if(!outDir)throw new Error('Use pnpm test:e2e to run isolated browser tests')
let server,closing=false
async function close(){
 if(closing)return
 closing=true
 if(server){
  server.httpServer.closeAllConnections()
  await new Promise(resolve=>server.httpServer.close(resolve))
 }
}
process.on('SIGTERM',()=>void close())
process.on('SIGINT',()=>void close())
try{
 // Do not load .env.local or use the real project's Supabase settings in tests.
 Object.assign(process.env,{
  VITE_SUPABASE_URL:mockOrigin,
  VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_e2e_fixture_only',
  VITE_PUBLIC_DEMO:'true',
  VITE_DEMO_EMAIL:demoEmail,
  VITE_DEMO_PASSWORD:demoPassword
 })
 await build({configFile:false,base:basePath,envFile:false,logLevel:'error',build:{outDir}})
 server=await preview({configFile:false,base:basePath,envFile:false,logLevel:'error',build:{outDir},preview:{host:'127.0.0.1',port:4175,strictPort:true}})
}catch(error){
 await close()
 throw error
}
