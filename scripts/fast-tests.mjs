import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const tests=readdirSync(root).filter(name=>name.endsWith('.test.js')).sort()
for(const args of [['scripts/sync-tokens.mjs','--check'],['--test',...tests]]){
 const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)process.exit(result.status??1)
}
