import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {preview} from 'vite'
import {chromium,expect} from '@playwright/test'
import {basePath} from './base-path.mjs'

assert.ok(existsSync('dist/storybook/index.html'),'Run pnpm build-storybook first')
assert.equal(existsSync('dist/storybook/tickets.csv'),false,'Storybook must not package the application dataset')
assert.equal(existsSync('dist/storybook/metadata.json'),false,'Storybook must not package export metadata')
const server=await preview({configFile:false,base:basePath,envFile:false,logLevel:'error',preview:{host:'127.0.0.1',port:0,strictPort:true}})
let browser
try{
 browser=await chromium.launch()
 const page=await browser.newPage()
 const origin='http://127.0.0.1:'+server.httpServer.address().port
 const root=origin+basePath+'storybook/'
 const external=[],errors=[],fonts=[]
 await page.route('**/*',route=>{
  if(new URL(route.request().url()).origin!==origin){external.push(new URL(route.request().url()).hostname);return route.abort()}
  return route.continue()
 })
 page.on('pageerror',error=>errors.push(error.message))
 page.on('response',response=>{if(response.url().endsWith('inter-variable.ttf'))fonts.push({url:response.url(),status:response.status()})})
 const res=await page.goto(root)
 assert.equal(res.status(),200)
 await expect(page.locator('#storybook-explorer-tree')).toBeVisible()
 const response=await page.request.get(root+'index.json')
 assert.equal(response.status(),200)
 const index=await response.json()
 const story=Object.values(index.entries).find(entry=>entry.type==='story'&&entry.name==='Filled search and selected importance')
 assert.ok(story,'Component catalog exposes the filled search example')
 const frameUrl=root+'iframe.html?id='+encodeURIComponent(story.id)+'&viewMode=story'
 await page.goto(frameUrl)
 await expect(page.locator('#topic-search')).toBeVisible()
 await expect(page.getByRole('button',{name:'Clear search'})).toBeVisible()
 await page.getByRole('button',{name:'Clear search'}).click()
 await expect(page.locator('#topic-search')).toHaveValue('')
 await page.evaluate(()=>document.fonts.ready)
 for(const [name,expanded,direction] of [['07 · Table Row','false','right'],['07a · Table Row Expanded','true','down']]){
  const entry=Object.values(index.entries).find(item=>item.type==='story'&&item.name===name)
  assert.ok(entry,'Component catalog exposes '+name)
  await page.goto(root+'iframe.html?id='+encodeURIComponent(entry.id)+'&viewMode=story')
  const toggle=page.locator('.topic-toggle')
  await expect(toggle).toHaveAttribute('aria-expanded',expanded)
  const actual=await toggle.locator('.topic-chevron').evaluate(el=>{
   const style=getComputedStyle(el)
   const svg=decodeURIComponent(style.backgroundImage).match(/<svg\b[\s\S]*<\/svg>/)?.[0]
   const path=new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('path')
   const length=path.getTotalLength(),first=path.getPointAtLength(0),tip=path.getPointAtLength(length/2),last=path.getPointAtLength(length)
   const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform)
   const vector=new DOMPoint(tip.x-(first.x+last.x)/2,tip.y-(first.y+last.y)/2).matrixTransform(matrix)
   return Math.abs(vector.x)>Math.abs(vector.y)?(vector.x>0?'right':'left'):(vector.y>0?'down':'up')
  })
  assert.equal(actual,direction)
 }
 const demo=Object.values(index.entries).find(item=>item.type==='story'&&item.name==='Demo access')
 assert.ok(demo,'Component catalog exposes the synthetic Demo access example')
 await page.goto(root+'iframe.html?id='+encodeURIComponent(demo.id)+'&viewMode=story')
 await expect(page.locator('.auth-demo strong')).toHaveCount(0)
 await expect(page.locator('.demo-shared p')).toHaveText('Use the following for both email and password:')
 await expect(page.locator('.demo-shared p')).toHaveCSS('font-size','12px')
 await expect(page.locator('.demo-shared p')).toHaveCSS('line-height','16px')
 await expect(page.locator('.demo-shared code')).toHaveCSS('font-size','15px')
 await expect(page.locator('.demo-shared code')).toHaveCSS('line-height','20px')
 await expect(page.locator('.demo-shared code')).toHaveText('visitor@example.test')
 await page.evaluate(()=>{window.copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.copied.push(value)}})})
 await page.getByRole('button',{name:'Copy demo credentials'}).click()
 await expect(page.locator('#demo-copy-status')).toHaveText('Copied.')
 await expect(page.locator('.demo-copy:visible .demo-copy-check')).toBeVisible()
 assert.deepEqual(await page.evaluate(()=>window.copied),['visitor@example.test'])
 const fallback=Object.values(index.entries).find(item=>item.type==='story'&&item.name==='Demo access · Different credentials')
 assert.ok(fallback,'Component catalog exposes the synthetic separate credentials example')
 await page.goto(root+'iframe.html?id='+encodeURIComponent(fallback.id)+'&viewMode=story')
 await expect(page.locator('#demo-separate .demo-separate-note')).toHaveText('Use these demo credentials:')
 await expect(page.locator('#demo-separate p:not(.demo-separate-note)')).toHaveCount(2)
 for(const row of await page.locator('#demo-separate p:not(.demo-separate-note)').all()){
  await expect(row.locator('.demo-credential-label')).toHaveCSS('font-size','12px')
  await expect(row.locator('.demo-credential-label')).toHaveCSS('line-height','16px')
  await expect(row.locator('code')).toHaveCSS('font-size','15px')
  await expect(row.locator('code')).toHaveCSS('line-height','20px')
  await expect(row).toHaveCSS('gap','8px')
 }
 const values=await page.locator('#demo-separate code').all()
 assert.equal(values.length,2)
 assert.equal((await values[0].boundingBox()).x,(await values[1].boundingBox()).x)
 await page.evaluate(()=>{window.copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.copied.push(value)}})})
 await page.getByRole('button',{name:'Copy demo password'}).click()
 await expect(page.locator('#demo-copy-status')).toHaveText('Copied.')
 assert.deepEqual(await page.evaluate(()=>window.copied),['fixture-only'])
 const header=Object.values(index.entries).find(item=>item.type==='story'&&item.name==='05 · Page Header')
 assert.ok(header,'Component catalog exposes the responsive header')
 await page.goto(root+'iframe.html?id='+encodeURIComponent(header.id)+'&viewMode=story')
 await expect(page.locator('header .wrap>span')).toBeVisible()
 await page.setViewportSize({width:650,height:844})
 await expect(page.locator('header .wrap>span')).toBeHidden()
 await expect(page.getByRole('link',{name:'Signal, home'})).toBeVisible()
 const ticket=Object.values(index.entries).find(item=>item.type==='story'&&item.name==='Mobile ticket details · Back to tickets')
 assert.ok(ticket,'Component catalog exposes the mobile ticket details')
 await page.setViewportSize({width:375,height:844})
 await page.goto(root+'iframe.html?id='+encodeURIComponent(ticket.id)+'&viewMode=story')
 const details=page.locator('#drawer')
 const back=details.getByRole('button',{name:'Back to tickets',exact:true})
 await expect(back).toBeVisible()
 await expect(back).toHaveCSS('height','40px')
 await expect(details.getByRole('button',{name:'Close',exact:true})).toHaveCount(0)
 assert.ok(fonts.some(f=>f.status===200&&f.url===root+'fonts/inter-variable.ttf'),'Inter font served from the Storybook subpath')
 assert.deepEqual(errors,[],'No browser script errors')
 assert.deepEqual(external,[],'No external network dependencies')
 console.log('Storybook smoke passed: manager, interactive clear, local font, both chevron directions, Demo access, responsive header and mobile ticket return')
}finally{
 if(browser)await browser.close()
 server.httpServer.closeAllConnections()
 await new Promise(resolve=>server.httpServer.close(resolve))
}
