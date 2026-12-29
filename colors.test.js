import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const tokens=JSON.parse(fs.readFileSync(new URL('./tokens/signal.tokens.json',import.meta.url),'utf8'))
const values=group=>Object.entries(group).filter(([key])=>key!=='$type')
const getColor=reference=>{
 const name=reference.match(/^\{palette\.([\w-]+)\}$/)?.[1]
 assert.ok(name,'Semantic color must directly alias a named base value')
 const token=tokens.palette[name]
 assert.ok(token,'Alias must resolve to the shared base palette')
 return token.$value
}

test('base palette has unique RGBA values and exact alpha channels',()=>{
 const seen=new Set()
 for(const [name,token] of values(tokens.palette)){
  const {hex,components,alpha}=token.$value
  assert.match(hex,/^#[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?$/)
  const rgba=hex.toUpperCase().padEnd(9,'F')
  assert.ok(!seen.has(rgba),'Duplicate base RGBA: '+name)
  seen.add(rgba)
  for(const [i,component] of components.entries())assert.ok(Math.abs(component-parseInt(rgba.slice(1+i*2,3+i*2),16)/255)<1e-6)
  assert.ok(Math.abs(alpha-parseInt(rgba.slice(7,9),16)/255)<1e-6)
 }
 assert.equal(seen.size,41)
})

test('light and dark have identical semantic role names and explicitly alias the shared palette',()=>{
 let count=0
 const referenced=new Set()
 for(const group of ['semantic-palette','semantic-labels']){
  const light=values(tokens[group]),dark=values(tokens['dark-mode'][group])
  assert.deepEqual(light.map(([name])=>name).sort(),dark.map(([name])=>name).sort())
  for(const [,token] of [...light,...dark]){
   getColor(token.$value)
   referenced.add(token.$value)
  }
  count+=light.length
 }
 assert.equal(count,31)
 assert.deepEqual([...referenced].sort(),values(tokens.palette).map(([name])=>'{palette.'+name+'}').sort())
})

test('alpha-bearing and chevron roles are generated from the exact authored primitive values',()=>{
 const expected={
  'focus-halo':['#19191926','#B4C7F033'],
  'overlay-scrim':['#19191955','#00000099'],
  'shadow-popover':['#1919191A','#00000066'],
  'text-secondary':['#606060','#A9ADB7'],
  'background-control-hover':['#EAEAEA','#373A42'],
  'background-action-hover':['#373A42','#D6D9E1'],
  'border-subtle':['#EAEAEA','#373A42']
 }
 const css=fs.readFileSync(new URL('./src/design-tokens.css',import.meta.url),'utf8')
 for(const [name,[light,dark]] of Object.entries(expected)){
  assert.equal(getColor(tokens['semantic-palette'][name].$value).hex,light)
  assert.equal(getColor(tokens['dark-mode']['semantic-palette'][name].$value).hex,dark)
  assert.ok(css.includes('--semantic-palette-'+name+':'+light+';'))
  assert.ok(css.includes('--semantic-palette-'+name+':'+dark+';'))
 }
 assert.equal(getColor(tokens['semantic-labels']['jira-background'].$value).hex,'#EAEAEA')
 assert.equal(getColor(tokens['dark-mode']['semantic-labels']['jira-background'].$value).hex,'#373A42')
 for(const color of ['#EAEAEA','#373A42'])assert.ok(css.includes('--semantic-labels-jira-background:'+color+';'))
 for(const [mode,primary,minor] of [[tokens,'#191919','#999999'],[tokens['dark-mode'],'#F3F4F6','#858891']]){
  assert.equal(getColor(mode['semantic-palette']['text-primary'].$value).hex,primary)
  assert.equal(getColor(mode['semantic-labels']['jira-minor-indicator'].$value).hex,minor)
  assert.equal(mode['semantic-labels']['label-text'],undefined)
  assert.ok(css.includes('--semantic-labels-jira-minor-indicator:'+minor+';'))
 }
 const darkRoles=['semantic-palette','semantic-labels'].flatMap(group=>values(tokens['dark-mode'][group]).map(([,token])=>token.$value))
 assert.equal(new Set(darkRoles).size,26)
 const lightRoles=['semantic-palette','semantic-labels'].flatMap(group=>values(tokens[group]).map(([,token])=>token.$value))
 assert.equal(new Set(lightRoles).size,22)
 assert.doesNotMatch(css,/--semantic-labels-label-text:/)
 for(const code of ['%23606060','%23A9ADB7'])assert.ok(css.includes(code))
 for(const name of ['style.css','dark-theme.css','chevron.svg']){
  const source=fs.readFileSync(new URL('./src/'+name,import.meta.url),'utf8')
  assert.doesNotMatch(source,/#(?:[\da-fA-F]{3}|[\da-fA-F]{4}|[\da-fA-F]{6}|[\da-fA-F]{8})(?=[\s;})"'])/,'No literal color outside generated tokens: '+name)
 }
})


test('light secondary text meets contrast while the chosen original focus color is retained',()=>{
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
 const luminance=c=>c.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)
 const contrast=(a,b)=>{const [lo,hi]=[luminance(a),luminance(b)].sort((x,y)=>x-y);return (hi+.05)/(lo+.05)}
 const dark=tokens['dark-mode']
 const dot=rgb(getColor(dark['semantic-labels']['jira-minor-indicator'].$value).hex)
 assert.ok(contrast(dot,rgb(getColor(dark['semantic-palette']['background-subtle'].$value).hex))>=3,'Minor dot contrasts against known Jira chip background')
 const palette=tokens['semantic-palette']
 const text=rgb(getColor(palette['text-secondary'].$value).hex)
 // The original light focus color was explicitly retained after reviewing its contrast.
 assert.equal(getColor(palette['border-interactive'].$value).hex,'#999999')
 assert.equal(getColor(palette['focus-halo'].$value).hex,'#19191926')
 for(const name of ['background-surface','background-page','background-subtle','background-selected','background-control-hover','border-default']){
  const bg=rgb(getColor(palette[name].$value).hex)
  assert.ok(contrast(text,bg)>=4.5,name+' light secondary text')
 }
 // This approved light-only adjustment must not change the dark counterparts.
 assert.equal(getColor(tokens['dark-mode']['semantic-palette']['text-secondary'].$value).hex,'#A9ADB7')
 assert.equal(getColor(tokens['dark-mode']['semantic-palette']['border-interactive'].$value).hex,'#858891')
})
