import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import AppShell from '../app-shell.vue';
import { createAppRouter } from '../../router/index.js';
import { session } from '../../shared/stores/session.js';

let activeRouter = null;
let activeWrapper = null;

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

async function renderShell(path, { userId = '2' } = {}) {
  window.history.replaceState(null, '', path);
  session.setUserId(userId);

  const router = createAppRouter({ session });
  const wrapper = mount(AppShell, {
    global: {
      plugins: [router]
    }
  });

  activeRouter = router;
  activeWrapper = wrapper;

  router.start();
  await router.isReady();
  await flushUi();
  await flushUi();

  return { router, wrapper };
}

beforeEach(() => {
  localStorage.clear();
  session.setUserId('2');
  window.history.replaceState(null, '', '/me');
  globalThis.fetch = vi.fn();
});

afterEach(() => {
  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;
  vi.restoreAllMocks();
});

test('app shell shows current member identity in the header', async () => {
  const { wrapper } = await renderShell('/me', { userId: '2' });

  expect(wrapper.find('.app-shell__session-name').text()).toBe('张三');
  expect(wrapper.find('.status-badge').text()).toBe('成员');
  expect(wrapper.find('.app-shell__session-button.is-active').text()).toBe('张三');
});

test('app shell updates header identity after switching to admin', async () => {
  const { wrapper } = await renderShell('/me', { userId: '2' });

  await wrapper.findAll('.app-shell__session-button')[0].trigger('click');
  await flushUi();

  expect(wrapper.find('.app-shell__session-name').text()).toBe('系统管理员');
  expect(wrapper.find('.status-badge').text()).toBe('管理员');
  expect(wrapper.find('.app-shell__session-button.is-active').text()).toBe('系统管理员');
});
