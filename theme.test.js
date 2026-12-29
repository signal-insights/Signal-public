import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {readTheme,applyTheme,toggleTheme,initializeTheme} from './src/theme.js'
import {pageHeader} from './src/ui.js'

function storage(initial){
 let value=initial
 return {
  getItem(key){assert.equal(key,'signal-theme');return value},
  setItem(key,next){assert.equal(key,'signal-theme');value=next}
 }
}
function controls(){
 const root={dataset:{themeSwitch:'enabled'}},listeners={},attributes={}
 const button={
  setAttribute(name,value){attributes[name]=value},
  addEventListener(name,fn){listeners[name]=fn},
  title:''
 }
 return {root,button,listeners,attributes}
}
test('dark is default and invalid preferences or unavailable storage are safe',()=>{
 for(const value of [null,'','dark','unknown'])assert.equal(readTheme(storage(value)),'dark')
 assert.equal(readTheme(storage('light')),'light')
 assert.equal(readTheme({getItem(){throw Error('Storage disabled')}}),'dark')
})
test('keyboard-accessible theme control switches and persists through reinitialization',()=>{
 const prefs=storage(null),first=controls()
 initializeTheme(first.root,first.button,prefs)
 assert.equal(first.root.dataset.theme,'dark')
 assert.equal(first.attributes['aria-pressed'],'true')
 assert.equal(first.button.title,'Switch to light theme')
 first.listeners.click()
 assert.equal(first.root.dataset.theme,'light')
 assert.equal(first.attributes['aria-pressed'],'false')
 assert.equal(first.button.title,'Switch to dark theme')
 assert.equal(prefs.getItem('signal-theme'),'light')
 const reloaded=controls()
 initializeTheme(reloaded.root,reloaded.button,prefs)
 assert.equal(reloaded.root.dataset.theme,'light')
 reloaded.listeners.click()
 assert.equal(readTheme(prefs),'dark')
 assert.equal(reloaded.attributes['aria-pressed'],'true')
})
test('theme can still switch when persistence is blocked',()=>{
 const {root,button,attributes}=controls()
 applyTheme('dark',root,button)
 assert.equal(toggleTheme(root,button,{setItem(){throw Error('Storage blocked')}}),'light')
 assert.equal(root.dataset.theme,'light')
 assert.equal(attributes['aria-pressed'],'false')
})
test('disabled theme switch forces dark without deleting the saved preference; re-enable restores it',()=>{
 const prefs=storage('light'),disabled=controls()
 disabled.root.dataset.themeSwitch='disabled'
 initializeTheme(disabled.root,disabled.button,prefs)
 assert.equal(disabled.root.dataset.theme,'dark')
 assert.equal(disabled.button.hidden,true)
 assert.equal(disabled.listeners.click,undefined)
 assert.equal(prefs.getItem('signal-theme'),'light')
 const enabled=controls()
 initializeTheme(enabled.root,enabled.button,prefs)
 assert.equal(enabled.root.dataset.theme,'light')
 assert.equal(enabled.button.hidden,false)
})
test('initial HTML forces dark before stylesheet when switch disabled and retains decorative icons',()=>{
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8')
 assert.match(html,/<html lang="en" data-theme="dark" data-theme-switch="disabled">/)
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
 assert.ok(html.indexOf('<script>')<html.indexOf('rel="stylesheet"'))
 for(const pref of ['light','dark',null]){
  const document={documentElement:{dataset:{theme:'dark',themeSwitch:'disabled'}}}
  vm.runInNewContext(script,{document,localStorage:storage(pref)})
  assert.equal(document.documentElement.dataset.theme,'dark')
  document.documentElement.dataset.themeSwitch='enabled'
  vm.runInNewContext(script,{document,localStorage:storage(pref)})
  assert.equal(document.documentElement.dataset.theme,pref==='light'?'light':'dark')
 }
 const document={documentElement:{dataset:{theme:'dark',themeSwitch:'disabled'}}}
 vm.runInNewContext(script,{document,localStorage:{getItem(){throw Error('Storage disabled')}}})
 assert.equal(document.documentElement.dataset.theme,'dark')
 const header=pageHeader()
 assert.match(header,/<button type="button" id="theme-toggle" hidden aria-label="Dark theme" aria-pressed="true"/)
 assert.match(header,/<svg class="theme-sun"[^>]+aria-hidden="true" focusable="false"/)
 assert.match(header,/<svg class="theme-moon"[^>]+aria-hidden="true" focusable="false"/)
})
