import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {preview} from 'vite'
import {basePath} from './base-path.mjs'
import {parseTicketsCsv} from '../src/csv.js'

assert.ok(existsSync('dist/index.html'),'Run pnpm build before the smoke test')
assert.equal(existsSync('dist/tickets.json'),false,'Archived JSON must not be in the public build')
const server=await preview({configFile:false,base:basePath,envFile:false,logLevel:'error',preview:{host:'127.0.0.1',port:0,strictPort:true}})
try{
 const origin='http://127.0.0.1:'+server.httpServer.address().port
 async function get(path,type){
  const res=await fetch(origin+path)
  assert.equal(res.status,200,path)
  assert.ok(res.headers.get('content-type')?.includes(type),path+' content type')
  return res.text()
 }
 const html=await get(basePath,'text/html')
 assert.match(html,/<title>Signal/)
 console.log('PASS production HTML')
 const script=html.match(/<script[^>]+src="([^"]+\.js)"[^>]*>/)?.[1]
 const css=html.match(/<link[^>]+href="([^"]+\.css)"[^>]*>/)?.[1]
 assert.ok(script&&css,'Built asset links')
 assert.ok((await get(script,'javascript')).length>0)
 console.log('PASS production JavaScript')
 const styles=await get(css,'text/css')
 assert.ok(styles.length>0)
 const font=styles.match(/url\(["']?([^)"']*inter-variable\.ttf)["']?\)/)?.[1]
 assert.ok(font&&font.startsWith(basePath),'Font path respects the deployment base')
 assert.equal((await fetch(origin+font)).status,200,'Production font')
 console.log('PASS production CSS')
 const csv=await get(basePath+'tickets.csv','text/csv')
 assert.match(csv,/^id,created,company,/)
 const records=parseTicketsCsv(csv)
 assert.equal(records.length,261,'Prepared demo contains 261 existing open tickets')
 assert.ok(records.every(record=>record.status==='open'),'No closed or resolved records in the built demo export')
 console.log('PASS production CSV')
 const metadata=JSON.parse(await get(basePath+'metadata.json','application/json'))
 assert.match(metadata.coverageStart,/^\d{4}-\d{2}-\d{2}$/)
 assert.match(metadata.exportedAt,/^\d{4}-\d{2}-\d{2}$/)
 console.log('PASS production metadata')
 console.log('Smoke: 5/5 checks passed; archived JSON absent')
}finally{
 server.httpServer.closeAllConnections()
 await new Promise(resolve=>server.httpServer.close(resolve))
}
