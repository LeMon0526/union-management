import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { RouterLink, RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import { createSessionStore } from '../../../../shared/stores/session.js';

let activeRouter = null;
let activeWrapper = null;

async function loadRouterModule() {
  vi.resetModules();
  return import('../../../../router/index.js');
}

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

async function renderRoute(path, { userId = '2' } = {}) {
  window.history.replaceState(null, '', path);
  if (userId !== undefined) {
    session.setUserId(userId);
  }

  const router = createAppRouter({ session });
  const wrapper = mount(
    {
      components: { RouterView },
      template: '<RouterView />'
    },
    {
      global: {
        plugins: [router]
      }
    }
  );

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
  window.history.replaceState(null, '', '/activities');
  globalThis.fetch = vi.fn();
});

afterEach(() => {
  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;
  vi.restoreAllMocks();
});

test('does not attach global listeners until the router is started', async () => {
  const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

  const { createAppRouter } = await loadRouterModule();
  const session = createSessionStore();
  const router = createAppRouter({ session });

  expect(addEventListenerSpy).not.toHaveBeenCalled();

  router.start();

  expect(addEventListenerSpy).toHaveBeenCalledWith('popstate', expect.any(Function));
});

test('does not expose identity switching on the me page', async () => {
  const { wrapper } = await renderRoute('/me', { userId: '2' });

  expect(wrapper.text()).toContain('张三');
  expect(wrapper.find('select').exists()).toBe(false);
  expect(wrapper.text()).not.toContain('切换身份');
  expect(wrapper.text()).not.toContain('活动管理');
  expect(wrapper.text()).not.toContain('奖品管理');
  expect(wrapper.text()).not.toContain('兑换管理');
});

test('shows admin entries for admin users on the me page', async () => {
  const { router, wrapper } = await renderRoute('/me', { userId: '1' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(wrapper.text()).toContain('系统管理员');
  expect(wrapper.text()).toContain('活动管理');
  expect(wrapper.text()).toContain('奖品管理');
  expect(wrapper.text()).toContain('兑换管理');
});

test('shows points admin entries for admin users on the me page', async () => {
  const { wrapper } = await renderRoute('/me', { userId: '1' });

  expect(wrapper.text()).toContain('积分规则');
  expect(wrapper.text()).toContain('积分流水');
  expect(wrapper.find('a[href="/admin/points/rules"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/points/ledger"]').exists()).toBe(true);
});

test('defaults to a non-admin member when no identity has been chosen', async () => {
  session.clearUserId();

  const { wrapper } = await renderRoute('/me', { userId: undefined });

  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).not.toContain('活动管理中心');
});

test('RouterLink only intercepts ordinary left-click navigations', async () => {
  const router = createAppRouter({ session });
  const pushSpy = vi.spyOn(router, 'push');

  const wrapper = mount(
    {
      components: { RouterLink },
      template: `
        <div>
          <RouterLink to="/me" target="_blank">Open in new tab</RouterLink>
          <RouterLink to="/me" class="plain-link">Open normally</RouterLink>
        </div>
      `
    },
    {
      global: {
        plugins: [router]
      }
    }
  );

  await wrapper.find('a[target="_blank"]').trigger('click', {
    button: 0
  });
  await wrapper.find('a.plain-link').trigger('click', {
    altKey: true,
    button: 0
  });
  await wrapper.find('a.plain-link').trigger('click', {
    button: 1
  });

  expect(pushSpy).not.toHaveBeenCalled();

  await wrapper.find('a.plain-link').trigger('click', {
    button: 0
  });

  expect(pushSpy).toHaveBeenCalledTimes(1);
});

test('redirects non-admin users away from /admin/activities', async () => {
  const { router } = await renderRoute('/activities', { userId: '2' });
  await router.push('/admin/activities');

  expect(router.currentRoute.value.fullPath).toBe('/me');
});

test('redirects a member away from a protected route on direct load', async () => {
  window.history.replaceState(null, '', '/admin/activities');

  const { router } = await renderRoute('/admin/activities', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from the admin points routes on direct load', async () => {
  window.history.replaceState(null, '', '/admin/points/rules');
  let result = await renderRoute('/admin/points/rules', { userId: '2' });

  expect(result.router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  window.history.replaceState(null, '', '/admin/points/ledger');
  result = await renderRoute('/admin/points/ledger', { userId: '2' });

  expect(result.router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from the reward admin routes on direct load', async () => {
  window.history.replaceState(null, '', '/admin/reward-redemptions/42');

  const { router } = await renderRoute('/admin/reward-redemptions/42', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from /admin/rewards on direct load', async () => {
  window.history.replaceState(null, '', '/admin/rewards');

  const { router } = await renderRoute('/admin/rewards', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from /admin/reward-redemptions on direct load', async () => {
  window.history.replaceState(null, '', '/admin/reward-redemptions');

  const { router } = await renderRoute('/admin/reward-redemptions', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from /admin/activities/:activityId/feedbacks on direct load', async () => {
  window.history.replaceState(null, '', '/admin/activities/3/feedbacks');

  const { router } = await renderRoute('/admin/activities/3/feedbacks', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects a member away from /admin/feedbacks/:feedbackId on direct load', async () => {
  window.history.replaceState(null, '', '/admin/feedbacks/3');

  const { router } = await renderRoute('/admin/feedbacks/3', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('redirects away immediately when an admin session downgrades on a protected route', async () => {
  const { router } = await renderRoute('/activities', { userId: '1' });
  session.setUserId('1');

  await router.push('/admin/activities');
  expect(router.currentRoute.value.fullPath).toBe('/admin/activities');

  session.setUserId('2');
  await flushUi();

  expect(router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});

test('normalizes unknown direct links to the fallback route', async () => {
  window.history.replaceState(null, '', '/does-not-exist');

  const { router } = await renderRoute('/does-not-exist', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/activities');
  expect(window.location.pathname).toBe('/activities');
});

test('keeps currentRoute in sync with popstate navigation', async () => {
  const { router } = await renderRoute('/activities', { userId: '1' });
  await router.push('/my-activities');
  expect(router.currentRoute.value.fullPath).toBe('/my-activities');

  window.history.pushState(null, '', '/points');
  window.dispatchEvent(new PopStateEvent('popstate'));

  expect(router.currentRoute.value.fullPath).toBe('/points');
});
