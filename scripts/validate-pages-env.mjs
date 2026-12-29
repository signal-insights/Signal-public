// All VITE_ settings below are intentionally public in this portfolio demo.
const env=process.env
const required=['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','VITE_DEMO_EMAIL','VITE_DEMO_PASSWORD']
const invalid=required.filter(name=>!env[name]?.trim())
if(env.VITE_PUBLIC_DEMO!=='true')invalid.push('VITE_PUBLIC_DEMO')
if(env.VITE_SUPABASE_URL&&!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.VITE_SUPABASE_URL.trim()))invalid.push('VITE_SUPABASE_URL')
if(env.VITE_SUPABASE_PUBLISHABLE_KEY&&!/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.VITE_SUPABASE_PUBLISHABLE_KEY.trim()))invalid.push('VITE_SUPABASE_PUBLISHABLE_KEY')
if(env.VITE_DEMO_EMAIL&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.VITE_DEMO_EMAIL.trim()))invalid.push('VITE_DEMO_EMAIL')
if(invalid.length){
 console.error('Missing or invalid public demo settings: '+[...new Set(invalid)].join(', '))
 process.exitCode=1
}else console.log('Public demo settings validated (values not logged).')
