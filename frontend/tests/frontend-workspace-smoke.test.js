import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';

import App from '../src/App.vue';

describe('frontend workspace scaffold', () => {
  test('declares the scaffold dependencies and boots the app shell', async () => {
    const pkg = (await import('../package.json', {
      with: { type: 'json' }
    })).default;

    expect(pkg.dependencies).toMatchObject({
      vue: expect.any(String)
    });
    expect(pkg.devDependencies).toMatchObject({
      '@vitejs/plugin-vue': expect.any(String),
      '@vue/test-utils': expect.any(String),
      eslint: expect.any(String),
      'eslint-plugin-vue': expect.any(String),
      jsdom: expect.any(String),
      vite: expect.any(String),
      vitest: expect.any(String)
    });
    expect(pkg.scripts).toMatchObject({
      dev: 'vite',
      build: 'vite build',
      lint: 'eslint src tests vite.config.js vitest.config.js',
      test: 'vitest run --config vitest.config.js'
    });

    const wrapper = mount(App);
    expect(wrapper.text()).toContain('工会活动管理');
    expect(wrapper.text()).toContain('前端工作区已启动。');
  });
});
