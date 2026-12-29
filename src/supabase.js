import {createClient} from '@supabase/supabase-js'

export function createSignalClient(env=import.meta.env){
 const url=env?.VITE_SUPABASE_URL?.trim()
 const key=env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
 if(!url||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)||!key?.startsWith('sb_publishable_')){
  throw new Error('Configure the Supabase connection in .env.local.')
 }
 return createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}})
}
