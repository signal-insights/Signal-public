import {test,expect} from '@playwright/test'

test('deployed Signal: sign in, find a topic and open a ticket',async({page,baseURL})=>{
 let stage='open deployed site'
 try{
  const response=await page.goto('./',{waitUntil:'domcontentloaded'})
  if(!response?.ok()||new URL(page.url()).href!==baseURL)throw Error()
  await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
  const shared=process.env.E2E_TEST_EMAIL===process.env.E2E_TEST_PASSWORD
  if(shared){
   await expect(page.locator('#demo-shared')).toBeVisible()
   await expect(page.locator('#demo-shared-note')).toHaveText('Use the following for both email and password:')
   await expect(page.getByRole('button',{name:'Copy demo credentials'})).toBeVisible()
  }else await expect(page.locator('#demo-separate')).toBeVisible()
  stage='sign in to real Supabase'
  await page.locator('#auth-email').fill(process.env.E2E_TEST_EMAIL)
  await page.locator('#auth-password').fill(process.env.E2E_TEST_PASSWORD)
  await page.getByRole('button',{name:'Enter demo',exact:true}).click()
  await expect(page.locator('#dashboard')).toBeVisible({timeout:20000})
  stage='load real dashboard metrics'
  await expect(page.locator('.stat strong')).toHaveText(['261','40','13'])
  stage='search for a topic'
  await page.locator('#topic-search').fill('Email integration')
  await expect(page.locator('.topic-row')).toHaveCount(1)
  const topic=page.locator('.topic-toggle')
  await expect(topic).toContainText('Email integration')
  stage='expand the topic'
  await topic.click()
  await expect(topic).toHaveAttribute('aria-expanded','true')
  await expect(page.locator('.topic-ticket').first()).toBeVisible()
  stage='open the ticket card'
  await page.locator('[data-ticket-id="CRM-0496"]').click()
  const card=page.locator('#ticket-panel')
  await expect(card).toBeVisible()
  await expect(page.locator('#drawer')).not.toHaveAttribute('open','')
  await expect(card.locator('.drawer-ticket-id')).toHaveText('CRM-0496')
  await expect(card.getByRole('heading',{name:'Клевер',exact:true})).toBeVisible()
  await expect(card.locator('article')).toContainText('Письма из корпоративной почты')
  stage='mobile accordion and ticket return'
  await card.getByRole('button',{name:'Close',exact:true}).click()
  await page.setViewportSize({width:375,height:844})
  await page.getByRole('button',{name:'Clear search'}).click()
  const mobileTopic=page.locator('.topic-toggle').filter({hasText:'Email integration'})
  await mobileTopic.scrollIntoViewIfNeeded()
  const row=mobileTopic.locator('xpath=ancestor::tr')
  const before=await row.evaluate(el=>el.getBoundingClientRect().top)
  await mobileTopic.click()
  await expect(mobileTopic).toHaveAttribute('aria-expanded','true')
  expect(Math.abs(await row.evaluate(el=>el.getBoundingClientRect().top)-before)).toBeLessThanOrEqual(1)
  const trigger=page.locator('[data-ticket-id="CRM-0496"]')
  await trigger.scrollIntoViewIfNeeded()
  const scrollY=await page.evaluate(()=>window.scrollY)
  await trigger.click()
  const modal=page.locator('#drawer')
  await expect(modal).toBeFocused()
  await expect(modal.getByRole('button',{name:'Close',exact:true})).toHaveCount(0)
  const back=modal.getByRole('button',{name:'Back to tickets',exact:true})
  await expect(back).toBeVisible()
  await expect(back).not.toBeFocused()
  await back.click()
  await expect(modal).not.toBeVisible()
  await expect(mobileTopic).toHaveAttribute('aria-expanded','true')
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-scrollY)).toBeLessThanOrEqual(1)
  stage='sign out'
  await page.getByRole('button',{name:'Sign out',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Enter the Signal demo'})).toBeVisible()
 }catch{
  // Report only a fixed stage label: locator errors can include the filled values.
  throw new Error('Live deployment check failed at: '+stage)
 }
})
