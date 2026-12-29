// Synthetic values used only by the isolated browser test build; not live credentials.
export const mockOrigin='https://signal-e2e.supabase.co'
export const demoEmail='visitor@example.test'
export const demoPassword=process.env.SIGNAL_E2E_SAME_CREDENTIALS==='1'?demoEmail:'fixture-only'
