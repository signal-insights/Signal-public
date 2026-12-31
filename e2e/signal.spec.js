import {test,expect} from '@playwright/test'
import {mockOrigin,demoEmail,demoPassword} from './fixtures.js'

const localOrigin='http://127.0.0.1:4175'
const user={
 id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',
 email:demoEmail,email_confirmed_at:'2026-01-01T00:00:00Z',confirmed_at:'2026-01-01T00:00:00Z',
 created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00Z',
 app_metadata:{provider:'email',providers:['email']},user_metadata:{},is_anonymous:false
}
const base64=value=>Buffer.from(JSON.stringify(value)).toString('base64url')
function session(){
 const expiry=Math.floor(Date.now()/1000)+3600
 return {
  access_token:base64({alg:'HS256',typ:'JWT'})+'.'+base64({sub:user.id,aud:'authenticated',role:'authenticated',exp:expiry})+'.fixture-signature',
  refresh_token:'fixture-refresh',expires_in:3600,expires_at:expiry,token_type:'bearer',user
 }
}

test.beforeEach(async({page})=>{
 // Block every non-local request except the mocked auth endpoints. No live Supabase calls.
 await page.route('**/*',async route=>{
  const request=route.request()
  const url=new URL(request.url())
  if(url.origin===localOrigin)return route.continue()
  if(url.origin!==mockOrigin)return route.abort()
  const headers={'access-control-allow-origin':localOrigin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers})
  if(url.pathname==='/auth/v1/token'&&request.method()==='POST'){
   const input=request.postDataJSON()
   if(url.searchParams.get('grant_type')==='password'&&input.email===demoEmail&&input.password===demoPassword)
    return route.fulfill({status:200,headers,json:session()})
   return route.fulfill({status:400,headers,json:{error_code:'invalid_credentials',code:'invalid_credentials',msg:'Invalid login credentials'}})
  }
  if(url.pathname==='/auth/v1/user')return route.fulfill({status:200,headers,json:user})
  if(url.pathname==='/auth/v1/logout')return route.fulfill({status:204,headers})
  return route.abort()
 })
 await page.goto('./')
 await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
 await expect(page.locator('#auth-email')).toHaveValue(demoEmail)
 await expect(page.locator('#auth-password')).toHaveValue(demoPassword)
 await expect(page.getByRole('button',{name:'Enter demo',exact:true})).toBeEnabled()
})

async function login(page){
 await page.locator('#auth-password').fill(demoPassword)
 await page.getByRole('button',{name:'Enter demo',exact:true}).click()
 await expect(page.locator('#dashboard')).toBeVisible()
}

test('demo access typography and mobile header use the agreed styles in both themes',async({page})=>{
 const tagline=page.locator('header .wrap>span'),logo=page.getByRole('link',{name:'Signal, home'})
 const checkHeader=async()=>{
  for(const width of [1440,651,650,375,320]){
   await page.setViewportSize({width,height:900})
   await expect(logo).toBeVisible()
   if(width>650){await expect(tagline).toBeVisible();await expect(tagline).toHaveCSS('border-inline-start-width','1px')}
   else await expect(tagline).toBeHidden()
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  }
 }
 for(const mode of ['light','dark']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
  await page.setViewportSize({width:1440,height:900})
  await expect(page.locator('#auth-demo')).toBeVisible()
  await expect(page.locator('#auth-demo strong')).toHaveCount(0)
  const shared=page.locator('#demo-shared'),separate=page.locator('#demo-separate')
  const primary=mode==='dark'?'rgb(243, 244, 246)':'rgb(25, 25, 25)'
  const secondary=mode==='dark'?'rgb(169, 173, 183)':'rgb(96, 96, 96)'
  if(demoEmail===demoPassword){
   await expect(shared).toBeVisible()
   await expect(separate).toBeHidden()
   const hint=shared.locator('#demo-shared-note'),code=shared.locator('code')
   await expect(hint).toHaveText('Use the following for both email and password:')
   await expect(code).toHaveText(demoEmail)
   await expect(hint).toHaveCSS('font-size','12px')
   await expect(hint).toHaveCSS('line-height','16px')
   await expect(hint).toHaveCSS('font-weight','500')
   await expect(hint).toHaveCSS('color',secondary)
   await expect(code).toHaveCSS('font-size','15px')
   await expect(code).toHaveCSS('line-height','20px')
   await expect(code).toHaveCSS('color',primary)
   await expect(shared).toHaveCSS('gap','4px')
   expect(await page.locator('#auth-demo').innerText()).toContain(demoEmail)
   expect((await page.locator('#auth-demo').innerText()).split(demoEmail).length-1).toBe(1)
  }else{
   await expect(shared).toBeHidden()
   await expect(separate).toBeVisible()
   await expect(separate.locator('.demo-separate-note')).toHaveText('Use these demo credentials:')
   await expect(separate.locator('.demo-separate-note')).toHaveCSS('font-size','12px')
   await expect(separate.locator('.demo-separate-note')).toHaveCSS('line-height','16px')
   await expect(separate.locator('.demo-separate-note')).toHaveCSS('font-weight','500')
   await expect(separate.locator('.demo-separate-note')).toHaveCSS('color',secondary)
   await expect(separate.locator('.demo-credential-label')).toHaveText(['Email:','Password:'])
   await expect(separate.locator('code')).toHaveText([demoEmail,demoPassword])
   for(const i of [0,1]){
    await expect(separate.locator('.demo-credential-label').nth(i)).toHaveCSS('font-size','12px')
    await expect(separate.locator('.demo-credential-label').nth(i)).toHaveCSS('line-height','16px')
    await expect(separate.locator('.demo-credential-label').nth(i)).toHaveCSS('color',secondary)
    await expect(separate.locator('code').nth(i)).toHaveCSS('font-size','15px')
    await expect(separate.locator('code').nth(i)).toHaveCSS('line-height','20px')
    await expect(separate.locator('code').nth(i)).toHaveCSS('color',primary)
    await expect(separate.locator('p:not(.demo-separate-note)').nth(i)).toHaveCSS('gap','8px')
   }
  }
  for(const width of [1440,375,320]){
   await page.setViewportSize({width,height:900})
   expect(await page.locator('#auth-demo').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
   if(demoEmail!==demoPassword){
    const [first,second]=await Promise.all([separate.locator('code').first().boundingBox(),separate.locator('code').last().boundingBox()])
    expect(Math.abs(first.x-second.x)).toBeLessThan(1)
   }
  }
  await checkHeader()
 }
 await page.setViewportSize({width:1440,height:900})
 await login(page)
 for(const mode of ['light','dark']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
  await checkHeader()
  await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible()
 }
})

test('login logo and card animate once, stay still on dashboard and respect reduced motion',async({page})=>{
 const paths=page.locator('header a svg path'),logo=page.locator('header a svg'),header=page.locator('header .wrap'),card=page.locator('#auth-panel')
 await page.emulateMedia({reducedMotion:'no-preference'})
 for(const width of [1440,375]){
  await page.setViewportSize({width,height:900})
  await page.reload()
  await expect(page.locator('#auth-form')).toBeVisible()
  await expect(paths).toHaveCount(4)
  const before=await logo.boundingBox(),headerBefore=await header.boundingBox()
  const cardGeometry=await card.evaluate(el=>[el.offsetTop,el.offsetHeight,el.offsetWidth])
  await expect(card).toHaveCSS('animation-name','signal-login-card-in')
  await expect(card).toHaveCSS('animation-duration','0.4s')
  await expect(card).toHaveCSS('animation-iteration-count','1')
  const animation=()=>paths.evaluateAll(nodes=>nodes.map(p=>({name:getComputedStyle(p).animationName,iterations:getComputedStyle(p).animationIterationCount,duration:getComputedStyle(p).animationDuration,delay:getComputedStyle(p).animationDelay,transform:getComputedStyle(p).transform})))
  const styles=await animation()
  expect(styles.map(p=>p.name)).toEqual(Array(4).fill('signal-logo-wave'))
  expect(styles.map(p=>p.delay)).toEqual(['0s','0.08s','0.16s','0.24s'])
  expect(styles.every(p=>p.iterations==='1'&&p.duration==='0.78s')).toBe(true)
  await expect.poll(async()=> (await animation()).some(p=>p.transform!=='none'&&p.transform!=='matrix(1, 0, 0, 1, 0, 0)')).toBe(true)
  await expect.poll(()=>paths.evaluateAll(nodes=>nodes.every(p=>p.getAnimations().length===0))).toBe(true)
  expect(await logo.boundingBox()).toEqual(before)
  expect(await header.boundingBox()).toEqual(headerBefore)
  expect(await card.evaluate(el=>[el.offsetTop,el.offsetHeight,el.offsetWidth])).toEqual(cardGeometry)
  await expect(card).toHaveCSS('opacity','1')
  await expect(card).toHaveCSS('transform','none')
  expect(await paths.evaluateAll(nodes=>nodes.every(p=>getComputedStyle(p).transform==='none'))).toBe(true)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
 await login(page)
 await expect(page.locator('#page-header')).not.toHaveClass(/login-logo-wave/)
 expect(await paths.evaluateAll(nodes=>nodes.every(p=>getComputedStyle(p).animationName==='none'))).toBe(true)
 await page.reload()
 await expect(page.locator('#dashboard')).toBeVisible()
 await expect(page.locator('#page-header')).not.toHaveClass(/login-logo-wave/)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await expect(page.locator('#auth-form')).toBeVisible()
 expect(await paths.evaluateAll(nodes=>nodes.every(p=>getComputedStyle(p).animationName==='none'))).toBe(true)
 await expect(card).toHaveCSS('animation-name','none')
})

test('invalid password shows an error without opening the dashboard',async({page})=>{
 await page.locator('#auth-password').fill('incorrect-fixture')
 await page.getByRole('button',{name:'Enter demo',exact:true}).click()
 await expect(page.locator('#auth-status')).toHaveText('Copy the demo credentials provided below and try again.')
 await expect(page.locator('#dashboard')).toBeHidden()
 await expect(page.getByRole('button',{name:'Enter demo',exact:true})).toBeEnabled()
})

test('demo pending CTA handles edited credentials, errors and success',async({page})=>{
 const email=page.locator('#auth-email'),password=page.locator('#auth-password')
 const enter=page.locator('#sign-in'),status=page.locator('#auth-status')
 for(const mode of ['light','dark']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
  await page.setViewportSize({width:mode==='dark'?320:1440,height:900})
  await expect(page.getByRole('button',{name:/Restore/})).toHaveCount(0)
  await email.fill('')
  await expect(enter).toBeDisabled()
  await email.fill(demoEmail)
  await password.fill('')
  await expect(enter).toBeDisabled()
  await password.fill('wrong-fixture')
  await enter.click()
  await expect(status).toHaveText('Copy the demo credentials provided below and try again.')
  await expect(page.locator('#auth-demo')).toBeVisible()
  await password.fill(demoPassword)
  await expect(enter).toBeEnabled()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
 let release
 const pending=new Promise(resolve=>{release=resolve})
 const route=`${mockOrigin}/auth/v1/token?**`
 await page.route(route,async request=>{await pending;await request.fallback()})
 const before=await enter.boundingBox()
 await enter.click()
 await expect(enter).toHaveText('Entering demo…')
 await expect(enter).toBeDisabled()
 await expect(enter).toHaveAttribute('aria-busy','true')
 expect(await enter.boundingBox()).toEqual(before)
 await expect(status).toBeEmpty()
 release()
 await expect(page.locator('#dashboard')).toBeVisible()
 await page.unroute(route)
 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await expect(enter).toHaveText('Enter demo')
 await page.route(route,request=>request.abort('internetdisconnected'))
 await enter.click()
 await expect(status).toHaveText('Could not sign in right now. Check your connection and try again.',{timeout:15000})
 await expect(enter).toHaveText('Enter demo')
 await expect(enter).toHaveAttribute('aria-busy','false')
 await expect(enter).toBeEnabled()
})

test('demo copy is opt-in, copies only its displayed value and has accessible feedback',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.evaluate(()=>{window.demoCopies=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.demoCopies.push(value)}}})})
 const buttons=page.locator('.demo-copy:visible')
 const expected=demoEmail===demoPassword?[demoEmail]:[demoEmail,demoPassword]
 await expect(buttons).toHaveCount(expected.length)
 expect(await page.evaluate(()=>window.demoCopies.length)).toBe(0)
 for(const mode of ['light','dark']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
  await page.setViewportSize({width:mode==='dark'?320:1440,height:900})
  for(const [i,value] of expected.entries()){
   const button=buttons.nth(i)
   await expect(button).toHaveCSS('width','24px')
   await expect(button).toHaveCSS('height','24px')
   await button.focus()
   await page.keyboard.press('Enter')
   await expect(page.locator('#demo-copy-status')).toHaveText('Copied.')
   await expect(button.locator('.demo-copy-check')).toBeVisible()
   expect(await page.evaluate(()=>window.demoCopies.at(-1))).toBe(value)
   await expect(button.locator('.demo-copy-icon')).toBeVisible({timeout:3000})
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Denied')}}}))
 await buttons.first().click()
 await expect(page.locator('#demo-copy-status')).toHaveText('Could not copy automatically. Copy the selected text manually.')
 expect(await page.evaluate(()=>window.getSelection().toString())).toBe(expected[0])
})

test('login, persisted session and sign-out work',async({page})=>{
 await login(page)
 await expect(page.locator('.stat strong')).toHaveText(['261','40','13'])
 await page.reload()
 await expect(page.locator('#dashboard')).toBeVisible()
 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
 await expect(page.locator('#dashboard')).toBeHidden()
 await page.reload()
 await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
})

test('mobile profile keeps the header compact and shows only the current account email on request',async({page})=>{
 const profile=page.getByRole('button',{name:'Profile',exact:true}),popup=page.locator('#account-popover'),email=page.locator('#account-email')
 await page.setViewportSize({width:375,height:800})
 await expect(profile).toBeHidden()
 await login(page)
 for(const mode of ['light','dark']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
  for(const width of [650,375,320]){
   await page.setViewportSize({width,height:800})
   await expect(email).toBeHidden()
   await expect(profile).toBeVisible()
   await expect(profile).toHaveCSS('width','40px')
   await expect(profile).toHaveCSS('height','40px')
   await expect(profile.locator('svg')).toHaveCSS('width','20px')
   await expect(profile).toHaveAttribute('aria-expanded','false')
   await expect(popup).toBeHidden()
   const logo=await page.getByRole('link',{name:'Signal, home'}).boundingBox(),button=await profile.boundingBox(),signout=await page.getByRole('button',{name:'Sign out',exact:true}).boundingBox(),header=await page.locator('header .wrap').boundingBox()
   expect(Math.abs((logo.y+logo.height/2)-(button.y+button.height/2))).toBeLessThan(1)
   expect(Math.abs(signout.y-button.y)).toBeLessThan(1)
   expect(header.height).toBe(64)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
   await profile.click()
   await expect(profile).toHaveAttribute('aria-expanded','true')
   await expect(popup).toBeVisible()
   await expect(popup).toHaveText(demoEmail)
   await expect(popup).toHaveCSS('padding','12px')
   await expect(popup).toHaveCSS('border-radius','12px')
   const pop=await popup.boundingBox();expect(pop.x).toBeGreaterThanOrEqual(0);expect(pop.x+pop.width).toBeLessThanOrEqual(width);expect(pop.y-button.y-button.height).toBe(8)
   await popup.click()
   await expect(popup).toBeVisible()
   await page.keyboard.press('Escape')
   await expect(popup).toBeHidden()
   await expect(profile).toBeFocused()
   await page.keyboard.press('Enter')
   await expect(popup).toBeVisible()
   await page.locator('.stat').first().click()
   await expect(popup).toBeHidden()
  }
  await profile.click()
  await page.setViewportSize({width:651,height:800})
  await expect(profile).toBeHidden()
  await expect(popup).toBeHidden()
  await expect(email).toBeVisible()
  await page.setViewportSize({width:1440,height:900})
  await expect(email).toHaveText(demoEmail)
  await expect(profile).toBeHidden()
 }
 await page.setViewportSize({width:375,height:800})
 await profile.click()
 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await expect(profile).toBeHidden()
 await expect(popup).toBeHidden()
 await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
})

test('login → search topic → expand → open ticket',async({page})=>{
 await login(page)
 await page.locator('#topic-search').fill('Email integration')
 await expect(page.locator('.topic-row')).toHaveCount(1)
 const topic=page.locator('.topic-toggle')
 await expect(topic).toContainText('Email integration')
 await topic.click()
 await expect(topic).toHaveAttribute('aria-expanded','true')
 await expect(page.locator('.topic-ticket').first()).toBeVisible()
 await page.locator('[data-ticket-id="CRM-0496"]').click()
 const card=page.locator('#ticket-panel')
 await expect(card).toBeVisible()
 await expect(card.locator('.drawer-ticket-id')).toHaveText('CRM-0496')
 await expect(card.getByRole('heading',{name:'Клевер',exact:true})).toBeVisible()
 await expect(card.locator('article')).toContainText('Письма из корпоративной почты')
 await expect(card.getByRole('link',{name:'anna.sokolova@klever.example'})).toBeVisible()
})

test('ticket panel stays beside the table on tablets and uses an overlay on phones',async({page})=>{
 await login(page)
 const topic=page.locator('.topic-toggle').filter({hasText:'Email integration'})
 await topic.click()
 const trigger=page.locator('[data-ticket-id="CRM-0496"]')
 await trigger.click()
 const sidebar=page.locator('#ticket-panel')
 const modal=page.locator('#drawer')
 const verifyLayout=async(width)=>{
  await page.setViewportSize({width,height:1000})
  if(width>=651){
   await expect(sidebar).toBeVisible()
   await expect(modal).not.toHaveAttribute('open','')
   const left=await page.locator('.workspace>.panel').boundingBox()
   const right=await sidebar.boundingBox()
   expect(right.x).toBeGreaterThanOrEqual(left.x+left.width)
   expect(Math.abs(right.y-left.y)).toBeLessThan(1)
   expect(Math.abs(right.height-left.height)).toBeLessThan(1)
   await expect(sidebar.locator('.drawer-ticket-id')).toHaveText('CRM-0496')
  }else{
   await expect(sidebar).toHaveCount(0)
   await expect(modal).toBeVisible()
   await expect(modal.locator('.drawer-ticket-id')).toHaveText('CRM-0496')
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  expect(await page.locator('#topics-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
 }
 for(const width of [1440,1100,1024,900,800,768,651,650,375,651])await verifyLayout(width)
 await page.keyboard.press('Escape')
 await expect(sidebar).toHaveCount(0)
 await expect(trigger).toBeFocused()
 await trigger.click()
 await verifyLayout(651)
 const close=sidebar.getByRole('button',{name:'Close',exact:true})
 await expect(close).toHaveCSS('width','40px')
 await expect(close.locator('svg')).toHaveCSS('width','16px')
 await expect(close.locator('svg')).toHaveCSS('height','16px')
 await verifyLayout(375)
 await expect(modal.getByRole('button',{name:'Close',exact:true}).locator('svg')).toHaveCSS('width','16px')
 await verifyLayout(651)
 await sidebar.getByRole('button',{name:'Close',exact:true}).click()
 await expect(trigger).toBeFocused()
})


test('theme remains dark despite saved light preference and dropdown options use 4px radius',async({page})=>{
 await page.evaluate(()=>localStorage.setItem('signal-theme','light'))
 await page.reload()
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
 await expect(page.locator('#theme-toggle')).toBeHidden()
 await expect(page.getByRole('button',{name:'Dark theme'})).toHaveCount(0)
 await login(page)
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
 await expect(page.locator('#theme-toggle')).toBeHidden()
 await page.locator('.topic-filters .dropdown-trigger').click()
 const option=page.locator('.dropdown-menu:not([hidden]) .dropdown-option').first()
 await expect(option).toBeVisible()
 await expect(option).toHaveCSS('border-radius','4px')
 await expect(page.locator('.dropdown-menu:not([hidden])')).toHaveCSS('border-radius','8px')
 await page.keyboard.press('Escape')
 await page.reload()
 await expect(page.locator('#dashboard')).toBeVisible()
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
 await expect(page.locator('#theme-toggle')).toBeHidden()
})


test('clear search restores matching rows, preserves the importance filter and returns focus',async({page})=>{
 await expect(page.getByRole('button',{name:'Clear search'})).toHaveCount(0)
 await login(page)
 const search=page.locator('#topic-search')
 const clear=page.getByRole('button',{name:'Clear search'})
 await expect(clear).toHaveCount(0)
 await expect(search).toHaveCSS('padding-right','32px')
 await expect(page.locator('.topic-row')).toHaveCount(13)
 await search.fill('Email integration')
 await expect(page.locator('.topic-row')).toHaveCount(1)
 await expect(clear).toBeVisible()
 await expect(clear).toHaveCSS('width','24px')
 await expect(clear).toHaveCSS('height','24px')
 await expect(clear).toHaveCSS('right','8px')
 await expect(search).toHaveCSS('padding-right','40px')
 await expect(clear.locator('svg')).toHaveCSS('width','16px')
 await expect(clear.locator('svg')).toHaveCSS('height','16px')
 await page.locator('.topic-toggle').click()
 await expect(page.locator('.topic-details:not([hidden])')).toBeVisible()
 await clear.click()
 await expect(search).toHaveValue('')
 await expect(search).toBeFocused()
 await expect(clear).toHaveCount(0)
 await expect(search).toHaveCSS('padding-right','32px')
 await expect(page.locator('.topic-row')).toHaveCount(13)
 await expect(page.locator('.topic-details:not([hidden])')).toHaveCount(0)
 await page.getByRole('combobox',{name:'Topic importance'}).click()
 await page.getByRole('option',{name:'High'}).click()
 await expect(page.locator('.topic-row')).toHaveCount(5)
 await search.fill('Email integration')
 await expect(page.locator('.topic-row')).toHaveCount(1)
 await search.press('Tab')
 await expect(clear).toBeFocused()
 await clear.press('Enter')
 await expect(search).toHaveValue('')
 await expect(search).toBeFocused()
 await expect(clear).toHaveCount(0)
 await expect(page.locator('#importance')).toHaveValue('high')
 await expect(page.locator('.topic-row')).toHaveCount(5)
})


test('high-importance topic uses ordinary text and the full row remains keyboard and pointer actionable',async({page})=>{
 await login(page)
 const item=page.locator('.main-topic')
 const title=item.locator('strong')
 const all=page.locator('#more-topics')
 const name=await title.textContent()
 await expect(item.locator('.main-topic-arrow')).toHaveCount(0)
 await expect(title).toHaveCSS('text-decoration-line','none')
 await item.hover()
 await expect(title).toHaveCSS('text-decoration-line','none')
 expect(await item.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
 await item.locator('.main-topic-meta').click()
 await expect(page.locator('.topic-row.active .topic-toggle')).toContainText(name)
 await expect(page.locator('#tickets-heading')).toBeFocused()
 await expect(page.locator('#tickets-heading')).toContainText(name)
 await all.hover()
 await expect(all).toHaveCSS('text-decoration-line','underline')
 await all.click()
 await expect(page.locator('.topic-row')).toHaveCount(5)
 await expect(page.locator('.topic-row.active')).toHaveCount(0)
 await all.focus()
 await page.keyboard.press('Tab')
 await expect(item).toBeFocused()
 await expect(item).toHaveCSS('outline-style','solid')
 await page.keyboard.press('Enter')
 await expect(page.locator('.topic-row.active .topic-toggle')).toContainText(name)
 await expect(page.locator('#tickets-heading')).toBeFocused()
})


test.describe('mobile login',()=>{
 test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 test('password masking never depends on Inter loading and the eye preserves the value',async({page})=>{
  let blockedFonts=0
  await page.route('**/fonts/inter-variable.ttf',route=>{
   blockedFonts++
   return route.abort()
  })
  await page.reload({waitUntil:'domcontentloaded'})
  const password=page.locator('#auth-password')
  const eye=page.locator('#toggle-password')
  await expect(password).toBeVisible()
  expect(blockedFonts).toBeGreaterThan(0)
  await expect(password).toHaveAttribute('type','password')
  await expect(password).toHaveCSS('font-family',/system-ui/)
  expect(await password.evaluate(el=>getComputedStyle(el).fontFamily.includes('Inter'))).toBe(false)
  expect(await password.evaluate((el,expected)=>el.value===expected,demoPassword)).toBe(true)
  await expect(eye).toHaveAttribute('aria-label','Show password')
  await expect(eye).toHaveAttribute('aria-pressed','false')
  await eye.tap()
  await expect(password).toHaveAttribute('type','text')
  await expect(password).toHaveCSS('font-family',/Inter/)
  await expect(eye).toHaveAttribute('aria-label','Hide password')
  expect(await password.evaluate((el,expected)=>el.value===expected,demoPassword)).toBe(true)
  await eye.tap()
  await expect(password).toHaveAttribute('type','password')
  await expect(password).toHaveCSS('font-family',/system-ui/)
  await expect(eye).toHaveAttribute('aria-pressed','false')
  expect(await password.evaluate((el,expected)=>el.value===expected,demoPassword)).toBe(true)
  // Cold reload with the webfont request held in flight, then released.
  await page.unroute('**/fonts/inter-variable.ttf')
  let releaseFont,requested=false
  const gate=new Promise(resolve=>{releaseFont=resolve})
  await page.route('**/fonts/inter-variable.ttf',async route=>{
   requested=true
   await gate
   await route.continue()
  })
  try{
   await page.reload({waitUntil:'domcontentloaded'})
   await expect(password).toBeVisible()
   await expect.poll(()=>requested).toBe(true)
   await expect(password).toHaveAttribute('type','password')
   await expect(password).toHaveCSS('font-family',/system-ui/)
  }finally{releaseFont()}
  await page.evaluate(()=>document.fonts.ready)
  await expect(password).toHaveAttribute('type','password')
  await expect(password).toHaveCSS('font-family',/system-ui/)
  await login(page)
 })
})

test('consolidated hover, shadow and chevron roles render in both themes',async({page})=>{
 const modes=[
  {name:'light',hover:'rgb(234, 234, 234)',stroke:'#606060',shadow:'rgba(25, 25, 25, 0.1)',menu:'0px 4px 14px 0px',popover:'0px 8px 24px 0px'},
  {name:'dark',hover:'rgb(55, 58, 66)',stroke:'#A9ADB7',shadow:'rgba(0, 0, 0, 0.4)',menu:'0px 12px 30px 0px',popover:'0px 12px 30px 0px'}
 ]
 const setMode=mode=>page.evaluate(value=>document.documentElement.dataset.theme=value,mode)
 for(const m of modes){
  await setMode(m.name)
  const email=page.locator('#auth-email')
  await expect(page.locator('.auth-panel')).toHaveCSS('border-radius','20px')
  await expect(email).toHaveCSS('border-radius','8px')
  await expect(page.locator('#toggle-password')).toHaveCSS('border-radius','4px')
  await email.hover()
  await expect(email).toHaveCSS('background-color',m.hover)
  const eye=page.locator('#toggle-password')
  await eye.hover()
  await expect(eye).toHaveCSS('background-color',m.hover)
  const submit=page.getByRole('button',{name:'Enter demo',exact:true})
  await submit.hover()
  await expect(submit).toHaveCSS('background-color',m.name==='dark'?'rgb(214, 217, 225)':'rgb(55, 58, 66)')
 }
 await login(page)
 for(const m of modes){
  // Exercise the preserved light styles in a test only; the user-facing switch stays disabled.
  await setMode(m.name)
  const expectedText=m.name==='dark'?'rgb(243, 244, 246)':'rgb(25, 25, 25)'
  const expectedMinor=m.name==='dark'?'rgb(133, 136, 145)':'rgb(153, 153, 153)'
  await expect(page.locator('.jira-priority--minor').first()).toHaveCSS('color',expectedText)
  await expect(page.locator('.jira-priority--minor .jira-priority-dot').first()).toHaveCSS('background-color',expectedMinor)
  await expect(page.locator('.stat').first()).toHaveCSS('border-radius','20px')
  await expect(page.locator('.main-topic')).toHaveCSS('border-radius','12px')
  await expect(page.locator('.main-topic-meta .jira-priority')).toHaveCSS('border-radius','16px')
  const filter=page.locator('.topic-filters .dropdown-trigger')
  await expect(filter).toHaveCSS('border-radius','8px')
  await filter.hover()
  await expect(filter).toHaveCSS('background-color',m.hover)
  const chevron=async(locator,pseudo=null)=>{
   const image=await locator.evaluate((el,pseudo)=>decodeURIComponent(getComputedStyle(el,pseudo).backgroundImage),pseudo)
   expect(image.toUpperCase()).toContain(m.stroke)
  }
  await chevron(filter.locator('.dropdown-chevron'))
  await filter.click()
  await expect(page.locator('.dropdown-menu:not([hidden])')).toHaveCSS('box-shadow',m.shadow+' '+m.menu)
  await page.keyboard.press('Escape')
  await page.locator('#info').click()
  await expect(page.locator('#method')).toHaveCSS('box-shadow',m.shadow+' '+m.popover)
  await expect(page.locator('#method')).toHaveCSS('border-top-color',m.hover)
  await expect(page.locator('#method')).toHaveCSS('border-radius','12px')
  await page.keyboard.press('Escape')
  await page.locator('#topic-search').fill('Email integration')
  const topic=page.locator('.topic-toggle')
  const topicIcon=topic.locator('.topic-chevron')
  const fallback=await page.evaluate(()=>{
   const chip=document.createElement('span');chip.className='jira-priority jira-priority--other';document.body.append(chip)
   try{const style=getComputedStyle(chip);return [style.backgroundColor,style.color]}finally{chip.remove()}
  })
  expect(fallback).toEqual([m.hover,expectedText])
  const direction=()=>topicIcon.evaluate(el=>{
   const style=getComputedStyle(el)
   const svg=decodeURIComponent(style.backgroundImage).match(/<svg\b[\s\S]*<\/svg>/)?.[0]
   const path=new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('path')
   const length=path.getTotalLength()
   const first=path.getPointAtLength(0), tip=path.getPointAtLength(length/2), last=path.getPointAtLength(length)
   const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform)
   const vector=new DOMPoint(tip.x-(first.x+last.x)/2,tip.y-(first.y+last.y)/2).matrixTransform(matrix)
   return Math.abs(vector.x)>Math.abs(vector.y)?(vector.x>0?'right':'left'):(vector.y>0?'down':'up')
  })
  await chevron(topicIcon)
  await expect.poll(direction).toBe('right')
  await topic.click()
  await expect(topic).toHaveAttribute('aria-expanded','true')
  await expect.poll(direction).toBe('down')
  await expect(page.locator('.topic-row th')).toHaveCSS('border-bottom-color',m.hover)
  await expect(page.locator('.topic-ticket-header')).toHaveCSS('border-bottom-color',m.hover)
  await expect(page.locator('.topic-ticket-list li').nth(1)).toHaveCSS('border-top-color',m.hover)
  await chevron(page.locator('.topic-ticket').first(),'::after')
  const next=page.locator('nav button:not(:disabled)').first()
  await next.hover()
  await expect(next).toHaveCSS('background-color',m.hover)
  await page.locator('[data-ticket-id="CRM-0496"]').click()
  const close=page.locator('#ticket-panel').getByRole('button',{name:'Close',exact:true})
  await close.hover()
  await expect(close).toHaveCSS('background-color',m.hover)
  await expect(page.locator('#ticket-panel .drawer-header')).toHaveCSS('border-bottom-color',m.hover)
  await expect(page.locator('#ticket-panel')).toHaveCSS('border-radius','20px')
  await expect(close).toHaveCSS('border-radius','8px')
  await expect(page.locator('#ticket-panel .drawer-contact')).toHaveCSS('border-radius','12px')
  await expect.poll(direction).toBe('down')
  await page.setViewportSize({width:800,height:1000})
  await expect.poll(direction).toBe('down')
  await page.setViewportSize({width:375,height:844})
  const modalClose=page.locator('#drawer').getByRole('button',{name:'Close',exact:true})
  await modalClose.hover()
  await expect(modalClose).toHaveCSS('background-color',m.hover)
  await modalClose.click()
  await page.setViewportSize({width:800,height:1000})
  await topic.click()
  await expect(topic).toHaveAttribute('aria-expanded','false')
  await expect.poll(direction).toBe('right')
  await page.setViewportSize({width:1440,height:1000})
  await page.locator('#topic-search').fill('')
 }
})
