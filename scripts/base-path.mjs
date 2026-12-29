// GitHub Pages provides the project path; local development defaults to the root.
export const basePath = '/' + (process.env.SIGNAL_BASE_PATH || '').split('/').filter(Boolean).map(segment=>segment+'/').join('')
