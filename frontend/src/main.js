import { createApp } from 'vue';

import AppShell from './app/app-shell.vue';
import { createAppRouter } from './router/index.js';
import './styles.css';

const router = createAppRouter();

router.start();

createApp(AppShell).use(router).mount('#app');
