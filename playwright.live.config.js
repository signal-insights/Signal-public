import {defineConfig} from '@playwright/test'

const required=['E2E_BASE_URL','E2E_TEST_EMAIL','E2E_TEST_PASSWORD']
const missing=required.filter(name=>!process.env[name]?.trim())
if(missing.length)throw new Error('Missing live E2E configuration: '+missing.join(', '))
let baseURL
try{
 const url=new URL(process.env.E2E_BASE_URL)
 if(url.protocol!=='https:'||!url.hostname.endsWith('.github.io')||url.username||url.password||url.search||url.hash)throw Error()
 if(!url.pathname.endsWith('/'))url.pathname+='/'
 baseURL=url.href
}catch{
 throw new Error('E2E_BASE_URL must be a public HTTPS GitHub Pages URL')
}
export default defineConfig({
 testDir:'./live-e2e',
 testMatch:'**/*.spec.js',
 workers:1,
 reporter:'list',
 retries:0,
 preserveOutput:'never',
 timeout:60000,
 use:{
  browserName:'chromium',
  baseURL,
  viewport:{width:1440,height:1000},
  screenshot:'off',
  video:'off',
  trace:'off'
 }
})
