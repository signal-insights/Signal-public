import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const outDir=await mkdtemp(join(tmpdir(),'signal-e2e-'))
try{
 const cli=fileURLToPath(new URL('../node_modules/@playwright/test/cli.js',import.meta.url))
 const result=spawnSync(process.execPath,[cli,'test',...process.argv.slice(2)],{
  stdio:'inherit',env:{...process.env,SIGNAL_E2E_OUT_DIR:outDir}
 })
 if(result.error)throw result.error
 process.exitCode=result.status??1
}finally{
 // The parent runner owns the temporary build and cleans up even on test failures.
 await rm(outDir,{recursive:true,force:true})
}
