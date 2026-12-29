import fs from 'node:fs'
import {fileURLToPath} from 'node:url'

const root=new URL('../',import.meta.url)
const tokens=JSON.parse(fs.readFileSync(new URL('tokens/signal.tokens.json',root),'utf8'))
const get=reference=>reference.split('.').reduce((value,key)=>value?.[key],tokens)?.$value
function resolve(value){
 if(typeof value==='string'&&/^\{.+\}$/.test(value))return resolve(get(value.slice(1,-1)))
 return value
}
function color(value){
 const v=resolve(value)
 if(!v||!v.hex)throw new Error('Invalid color')
 return v.hex
}
const chevronTemplate=fs.readFileSync(new URL('src/chevron.svg',root),'utf8').trim()
function chevronImage(theme){
 const stroke=color(theme['semantic-palette']['text-secondary'].$value)
 return `url("data:image/svg+xml,${encodeURIComponent(chevronTemplate.replace('currentColor',stroke))}")`
}
function dimension(value){
 const v=resolve(value)
 if(!v||typeof v.value!=='number')throw new Error('Invalid dimension')
 return `${v.value}${v.unit}`
}
const lines=['/* Generated from tokens/signal.tokens.json via pnpm tokens. */',':root{']
for(const group of ['semantic-palette','semantic-labels']){
 for(const [name,token] of Object.entries(tokens[group])){
  if(name==='$type')continue
  lines.push(` --${group}-${name}:${color(token.$value)};`)
 }
}
lines.push(` --icon-chevron-image:${chevronImage(tokens)};`)
for(const [name,token] of Object.entries(tokens.space)){
 if(name==='$type')continue
 lines.push(` --space-${name}:${dimension(token.$value)};`)
}
for(const [name,token] of Object.entries(tokens.radius)){
 if(name==='$type')continue
 lines.push(` --radius-${name}:${dimension(token.$value)};`)
}
for(const [name,token] of Object.entries(tokens.typography)){
 if(name==='$type')continue
 const t=token.$value
 lines.push(` --text-${name}-size:${dimension(t.fontSize)};`)
 lines.push(` --text-${name}-line-height:${dimension(t.lineHeightDimension)};`)
 lines.push(` --text-${name}-weight:${resolve(t.fontWeight)};`)
 lines.push(` --text-${name}-tracking:${dimension(t.letterSpacing)};`)
}
lines.push('}',':root[data-theme="dark"]{')
for(const group of ['semantic-palette','semantic-labels']){
 for(const [name,token] of Object.entries(tokens['dark-mode'][group])){
  if(name==='$type')continue
  lines.push(` --${group}-${name}:${color(token.$value)};`)
 }
}
lines.push(` --icon-chevron-image:${chevronImage(tokens['dark-mode'])};`)
lines.push('}','')
const output=lines.join('\n')
const path=fileURLToPath(new URL('src/design-tokens.css',root))
if(process.argv.includes('--check')){
 if(!fs.existsSync(path)||fs.readFileSync(path,'utf8')!==output){
  console.error('Design tokens out of sync. Run pnpm tokens.')
  process.exitCode=1
 }
}else fs.writeFileSync(path,output)
