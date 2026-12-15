import { mount } from 'svelte'
import { inject } from '@vercel/analytics'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './app.css'
import App from './App.svelte'

// Page views on Vercel. The script also follows client-side route changes.
inject({ mode: import.meta.env.DEV ? 'development' : 'production', framework: 'svelte' })

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
