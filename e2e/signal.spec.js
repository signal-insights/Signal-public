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
 await expect(page.getByRole('heading',{name:'Sign in to Signal'})).toBeVisible()
 await expect(page.locator('#auth-email')).toHaveValue(demoEmail)
 await expect(page.locator('#auth-password')).toHaveValue(demoPassword)
 await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled()
})

async function login(page){
 await page.locator('#auth-password').fill(demoPassword)
 await page.getByRole('button',{name:'Sign in',exact:true}).click()
 await expect(page.locator('#dashboard')).toBeVisible()
}

test('invalid password shows an error without opening the dashboard',async({page})=>{
 await page.locator('#auth-password').fill('incorrect-fixture')
 await page.getByRole('button',{name:'Sign in',exact:true}).click()
 await expect(page.locator('#auth-status')).toHaveText('Incorrect email or password.')
 await expect(page.locator('#dashboard')).toBeHidden()
 await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled()
})

test('login, persisted session and sign-out work',async({page})=>{
 await login(page)
 await expect(page.locator('.stat strong')).toHaveText(['261','40','13'])
 await page.reload()
 await expect(page.locator('#dashboard')).toBeVisible()
 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Sign in to Signal'})).toBeVisible()
 await expect(page.locator('#dashboard')).toBeHidden()
 await page.reload()
 await expect(page.getByRole('heading',{name:'Sign in to Signal'})).toBeVisible()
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
