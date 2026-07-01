import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/mall-360-store-map/' : '/',
  plugins: [vue()]
}));
