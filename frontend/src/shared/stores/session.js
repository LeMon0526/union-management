import { computed, ref } from 'vue';

const STORAGE_KEY = 'union-management.session.user-id';
const DEFAULT_USER_ID = '1';

const demoUsers = [
  {
    userId: '1',
    name: '系统管理员',
    isAdmin: true
  },
  {
    userId: '2',
    name: '张三',
    isAdmin: false
  },
  {
    userId: '3',
    name: '李四',
    isAdmin: false
  },
  {
    userId: '4',
    name: '王五',
    isAdmin: false
  },
  {
    userId: '5',
    name: '赵六',
    isAdmin: false
  }
];

const userById = new Map(demoUsers.map((user) => [user.userId, user]));

function getDefaultStorage() {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;

  if (!isStorageLike(storage)) {
    return null;
  }

  return storage;
}

function isStorageLike(storage) {
  return Boolean(
    storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function' &&
      typeof storage.removeItem === 'function'
  );
}

function getInitialUserId(storage) {
  const storedUserId = storage?.getItem(STORAGE_KEY);

  if (storedUserId && userById.has(storedUserId)) {
    return storedUserId;
  }

  return DEFAULT_USER_ID;
}

export function createSessionStore({ storage = getDefaultStorage() } = {}) {
  const selectedUserId = ref(getInitialUserId(storage));
  const listeners = new Set();

  const currentUser = computed(() => userById.get(selectedUserId.value) ?? userById.get(DEFAULT_USER_ID));
  const isAdmin = computed(() => currentUser.value?.isAdmin ?? false);

  function notify() {
    for (const listener of listeners) {
      listener({
        currentUser: currentUser.value,
        isAdmin: isAdmin.value,
        selectedUserId: selectedUserId.value
      });
    }
  }

  function persistUserId(userId) {
    selectedUserId.value = userId;
    storage?.setItem(STORAGE_KEY, userId);
    notify();
  }

  function setUserId(userId) {
    if (!userById.has(userId)) {
      return;
    }

    persistUserId(userId);
  }

  function clearUserId() {
    persistUserId(DEFAULT_USER_ID);
    storage?.removeItem(STORAGE_KEY);
  }

  function subscribe(listener) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  return {
    clearUserId,
    currentUser,
    isAdmin,
    selectedUserId,
    setUserId,
    subscribe,
    users: demoUsers
  };
}

export const session = createSessionStore();
export { STORAGE_KEY, demoUsers };
