import { computed, h, inject, markRaw, ref } from 'vue';

import ActivityDetailPage from '../modules/member/activity/activity-detail-page.vue';
import ActivityListPage from '../modules/member/activity/activity-list-page.vue';
import MemberFeedbackDetailPage from '../modules/member/activity/member-feedback-detail-page.vue';
import MemberFeedbackWritePage from '../modules/member/activity/member-feedback-write-page.vue';
import MemberSigninScanPage from '../modules/member/activity/member-signin-scan-page.vue';
import MemberSigninResultPage from '../modules/member/activity/member-signin-result-page.vue';
import AdminActivitiesPage from '../modules/admin/activity/admin-activities-page.vue';
import AdminActivityFormPage from '../modules/admin/activity/admin-activity-form-page.vue';
import AdminActivityRegistrationsPage from '../modules/admin/activity/admin-activity-registrations-page.vue';
import AdminActivitySigninsPage from '../modules/admin/activity/admin-activity-signins-page.vue';
import AdminActivityFeedbacksPage from '../modules/admin/feedback/admin-activity-feedbacks-page.vue';
import AdminFeedbackDetailPage from '../modules/admin/feedback/admin-feedback-detail-page.vue';
import AdminRewardFormPage from '../modules/admin/reward/admin-reward-form-page.vue';
import AdminRewardsPage from '../modules/admin/reward/admin-rewards-page.vue';
import AdminRewardRedemptionDetailPage from '../modules/admin/reward/admin-reward-redemption-detail-page.vue';
import AdminRewardRedemptionsPage from '../modules/admin/reward/admin-reward-redemptions-page.vue';
import AdminPointsLedgerPage from '../modules/admin/points/admin-points-ledger-page.vue';
import AdminPointsRulesPage from '../modules/admin/points/admin-points-rules-page.vue';
import MyActivitiesPage from '../modules/member/activity/my-activities-page.vue';
import MePage from '../modules/member/profile/me-page.vue';
import MemberPointsLedgerPage from '../modules/member/points/member-points-ledger-page.vue';
import PointsCenterPage from '../modules/member/points/points-center-page.vue';
import MemberRewardDetailPage from '../modules/member/points/member-reward-detail-page.vue';
import MemberRewardListPage from '../modules/member/points/member-reward-list-page.vue';
import MemberRewardRedeemPage from '../modules/member/points/member-reward-redeem-page.vue';
import MemberRewardRedemptionsPage from '../modules/member/points/member-reward-redemptions-page.vue';
import MemberRewardRedemptionDetailPage from '../modules/member/points/member-reward-redemption-detail-page.vue';
import MobilePage from '../shared/components/mobile-page.vue';
import { session } from '../shared/stores/session.js';

const routerKey = Symbol('app-router');
const fallbackPath = '/activities';
function normalizePath(path) {
  if (!path) {
    return '/';
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return normalizedPath.length > 1 && normalizedPath.endsWith('/')
    ? normalizedPath.slice(0, -1)
    : normalizedPath;
}

function splitPathAndQuery(path) {
  if (!path) {
    return {
      path: '/',
      query: {},
      queryString: ''
    };
  }

  const [pathnameWithHash, rawQueryString = ''] = String(path).split('?');
  const pathname = pathnameWithHash.split('#')[0];
  const normalizedPath = normalizePath(pathname);
  const searchParams = new URLSearchParams(rawQueryString);
  const query = {};

  for (const [key, value] of searchParams.entries()) {
    query[key] = value;
  }

  return {
    path: normalizedPath,
    query,
    queryString: searchParams.toString()
  };
}

function joinPathAndQuery(path, queryString) {
  return queryString ? `${path}?${queryString}` : path;
}

function createPage(title, subtitle, eyebrow = 'Union Management') {
  return {
    name: `${title}Page`,
    setup() {
      return () =>
        h(MobilePage, {
          eyebrow,
          subtitle,
          title
        });
    }
  };
}

const routes = [
  {
    component: ActivityListPage,
    path: '/activities'
  },
  {
    component: MyActivitiesPage,
    path: '/my-activities'
  },
  {
    component: MemberFeedbackWritePage,
    path: '/activities/:activityId/feedback/write'
  },
  {
    component: MemberFeedbackDetailPage,
    path: '/activities/:activityId/feedback'
  },
  {
    component: MemberSigninScanPage,
    path: '/activities/:activityId/signin-scan'
  },
  {
    component: MemberSigninResultPage,
    path: '/activities/:activityId/signin-result'
  },
  {
    component: ActivityDetailPage,
    path: '/activities/:activityId'
  },
  {
    component: PointsCenterPage,
    path: '/points'
  },
  {
    component: MemberPointsLedgerPage,
    path: '/points/ledger'
  },
  {
    component: MemberRewardListPage,
    path: '/rewards'
  },
  {
    component: MemberRewardDetailPage,
    path: '/rewards/:rewardId'
  },
  {
    component: MemberRewardRedeemPage,
    path: '/rewards/:rewardId/redeem'
  },
  {
    component: MemberRewardRedemptionsPage,
    path: '/reward-redemptions'
  },
  {
    component: MemberRewardRedemptionDetailPage,
    path: '/reward-redemptions/:id'
  },
  {
    component: MePage,
    path: '/me'
  },
  {
    component: AdminActivitiesPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities'
  },
  {
    component: AdminActivityFormPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities/create'
  },
  {
    component: AdminActivityFormPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities/:activityId/edit'
  },
  {
    component: AdminActivityRegistrationsPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities/:activityId/registrations'
  },
  {
    component: AdminActivitySigninsPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities/:activityId/signins'
  },
  {
    component: AdminActivityFeedbacksPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/activities/:activityId/feedbacks'
  },
  {
    component: AdminFeedbackDetailPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/feedbacks/:feedbackId'
  },
  {
    component: AdminRewardFormPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/rewards/create'
  },
  {
    component: AdminRewardFormPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/rewards/:rewardId/edit'
  },
  {
    component: AdminRewardsPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/rewards'
  },
  {
    component: AdminRewardRedemptionsPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/reward-redemptions'
  },
  {
    component: AdminRewardRedemptionDetailPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/reward-redemptions/:id'
  },
  {
    component: AdminPointsRulesPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/points/rules'
  },
  {
    component: AdminPointsLedgerPage,
    meta: {
      requiresAdmin: true
    },
    path: '/admin/points/ledger'
  }
];

function matchRoutePath(routePath, actualPath) {
  const routeSegments = normalizePath(routePath).split('/').filter(Boolean);
  const pathSegments = normalizePath(actualPath).split('/').filter(Boolean);

  if (routeSegments.length !== pathSegments.length) {
    return null;
  }

  const params = {};

  for (let index = 0; index < routeSegments.length; index += 1) {
    const routeSegment = routeSegments[index];
    const pathSegment = pathSegments[index];

    if (routeSegment.startsWith(':')) {
      params[routeSegment.slice(1)] = pathSegment;
      continue;
    }

    if (routeSegment !== pathSegment) {
      return null;
    }
  }

  return params;
}

function findRoute(path) {
  const normalizedPath = normalizePath(path);

  for (const route of routes) {
    const params = matchRoutePath(route.path, normalizedPath);

    if (params) {
      return {
        params,
        route
      };
    }
  }

  return null;
}

function readLocationPath() {
  if (typeof window === 'undefined' || !window.location) {
    return '/';
  }

  return joinPathAndQuery(normalizePath(window.location.pathname || '/'), window.location.search.slice(1));
}

function createRouteState(path) {
  const { path: normalizedPath, query, queryString } = splitPathAndQuery(path);
  const directMatch = findRoute(normalizedPath);
  const match = directMatch ?? findRoute(fallbackPath);
  const record = match?.route ?? null;
  const canonicalPath = directMatch ? normalizedPath : fallbackPath;
  const fullPath = directMatch ? joinPathAndQuery(canonicalPath, queryString) : fallbackPath;

  return {
    component: markRaw(record?.component ?? createPage('活动列表', '这里会展示面向成员的活动列表。')),
    fullPath,
    meta: record?.meta ?? {},
    params: match?.params ?? {},
    query: directMatch ? query : {},
    path: canonicalPath,
    record
  };
}

function applyBrowserUrl(path, replace = false) {
  if (typeof window === 'undefined' || !window.history) {
    return;
  }

  const { path: normalizedPath, queryString } = splitPathAndQuery(path);
  const nextPath = joinPathAndQuery(normalizedPath, queryString);
  const method = replace ? 'replaceState' : 'pushState';
  window.history[method](null, '', nextPath === '/' ? '/' : nextPath);
}

function resolvePath(path, activeSession) {
  const { path: normalizedPath, queryString } = splitPathAndQuery(path);
  const match = findRoute(normalizedPath) ?? findRoute(fallbackPath);
  const route = match?.route ?? null;
  const canonicalPath = route ? normalizedPath : fallbackPath;

  if (route?.meta?.requiresAdmin && !activeSession.currentUser.value?.isAdmin) {
    return '/me';
  }

  return route ? joinPathAndQuery(canonicalPath, queryString) : canonicalPath;
}

function resolveWithGuards(path, activeSession, guards, currentRoute, visited = new Set()) {
  const canonicalPath = resolvePath(path, activeSession);

  if (visited.has(canonicalPath)) {
    return fallbackPath;
  }

  visited.add(canonicalPath);

  const targetRoute = createRouteState(canonicalPath);

  for (const guard of guards) {
    const result = guard(targetRoute);

    if (typeof result === 'string') {
      return resolveWithGuards(result, activeSession, guards, currentRoute, visited);
    }

    if (result === false) {
      return currentRoute.value.fullPath;
    }
  }

  return targetRoute.fullPath;
}

export function createAppRouter({ session: activeSession = session } = {}) {
  const guards = [];
  const currentRoute = ref(
    createRouteState(resolveWithGuards(readLocationPath(), activeSession, guards, { value: createRouteState(fallbackPath) }))
  );

  let started = false;
  let disposed = false;
  let popstateHandler = null;
  let unsubscribeSession = null;

  function syncRoute(path, { replace = false } = {}) {
    if (disposed) {
      return currentRoute.value;
    }

    const resolvedPath = resolveWithGuards(path, activeSession, guards, currentRoute);
    const nextRoute = createRouteState(resolvedPath);

    currentRoute.value = nextRoute;

    if (started) {
      applyBrowserUrl(nextRoute.fullPath, replace || resolvePath(path, activeSession) !== nextRoute.fullPath);
    }

    return nextRoute;
  }

  function handlePopstate() {
    syncRoute(readLocationPath(), { replace: true });
  }

  function handleSessionChange() {
    if (currentRoute.value.record?.meta?.requiresAdmin && !activeSession.currentUser.value?.isAdmin) {
      syncRoute('/me', { replace: true });
    }
  }

  function start() {
    if (started || disposed) {
      return;
    }

    started = true;

    if (typeof window !== 'undefined' && window.addEventListener) {
      const browserPath = readLocationPath();
      if (browserPath !== currentRoute.value.fullPath) {
        applyBrowserUrl(currentRoute.value.fullPath, true);
      }

      popstateHandler = handlePopstate;
      window.addEventListener('popstate', popstateHandler);
      unsubscribeSession = activeSession.subscribe(handleSessionChange);
      syncRoute(readLocationPath(), { replace: true });
    }
  }

  function dispose() {
    if (disposed) {
      return;
    }

    disposed = true;

    if (typeof window !== 'undefined' && window.removeEventListener && popstateHandler) {
      window.removeEventListener('popstate', popstateHandler);
    }

    if (unsubscribeSession) {
      unsubscribeSession();
    }

    guards.length = 0;
  }

  const router = {
    beforeEach(guard) {
      guards.push(guard);
      return () => {
        const guardIndex = guards.indexOf(guard);
        if (guardIndex >= 0) {
          guards.splice(guardIndex, 1);
        }
      };
    },
    currentRoute,
    dispose,
    session: activeSession,
    install(app) {
      app.provide(routerKey, router);
      app.config.globalProperties.$router = router;
      start();
    },
    isReady() {
      return Promise.resolve();
    },
    push(path) {
      start();
      return Promise.resolve(syncRoute(path));
    },
    replace(path) {
      start();
      return Promise.resolve(syncRoute(path, { replace: true }));
    },
    start
  };

  return router;
}

export const RouterLink = {
  name: 'RouterLink',
  inheritAttrs: false,
  props: {
    to: {
      type: String,
      required: true
    }
  },
  setup(props, { attrs, slots }) {
    const routerInstance = inject(routerKey);

    if (!routerInstance) {
      throw new Error('RouterLink requires an installed app router.');
    }

    const isActive = computed(() => routerInstance.currentRoute.value.path === normalizePath(props.to));

    function onClick(event) {
      const target = event.currentTarget?.getAttribute?.('target') ?? attrs.target;

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey ||
        (target && target !== '_self')
      ) {
        return;
      }

      event.preventDefault();
      routerInstance.push(props.to);
    }

    return () =>
      h(
        'a',
        {
          ...attrs,
          class: [attrs.class, 'router-link', isActive.value ? 'router-link-active' : ''],
          href: normalizePath(props.to),
          onClick
        },
        slots.default?.()
      );
  }
};

export function useRouter() {
  const routerInstance = inject(routerKey);

  if (!routerInstance) {
    throw new Error('useRouter requires an installed app router.');
  }

  return routerInstance;
}

export const RouterView = {
  name: 'RouterView',
  setup() {
    const routerInstance = useRouter();

    return () => {
      const view = routerInstance.currentRoute.value.component;
      return view
        ? h(view, {
            route: routerInstance.currentRoute.value,
            session: routerInstance.session
          })
        : null;
    };
  }
};
