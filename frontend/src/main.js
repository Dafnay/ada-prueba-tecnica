import { createWebHistory } from 'vue-router'
import 'primeicons/primeicons.css'

import { createAdaApp } from './app'
import './styles/tokens.css'
import './style.css'

createAdaApp({ history: createWebHistory() }).app.mount('#app')
