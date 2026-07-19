(function () {
  const API_URL = 'https://script.google.com/macros/s/AKfycbwcvDaJPlVR1Lzp8j8Lx6WHl1MYZBmvN8P1vzCj0YC-V8yQiqGb0a3S7-uXRQ8hMLwvYQ/exec';
  function request(action, parameters = {}) {
    return new Promise((resolve, reject) => {
      const callbackName = `cb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      const script = document.createElement('script');
      const cleanup = () => { script.remove(); delete window[callbackName]; };
      const timer = setTimeout(() => { cleanup(); reject(new Error('연결 시간이 초과됐어요. 다시 시도해 주세요.')); }, 15000);
      window[callbackName] = (response) => {
        clearTimeout(timer);
        cleanup();
        response && response.ok ? resolve(response.data) : reject(new Error(response && response.error || '요청을 처리하지 못했어요.'));
      };
      const query = new URLSearchParams({ action, callback: callbackName, ...parameters });
      script.src = `${API_URL}?${query.toString()}`;
      script.onerror = () => { clearTimeout(timer); cleanup(); reject(new Error('서버에 연결하지 못했어요.')); };
      document.head.append(script);
    });
  }
  window.SiwooApi = Object.freeze({
    request,
    list: () => request('list'),
    create: (payload) => request('create', { payload: JSON.stringify(payload) }),
    update: (id, payload) => request('update', { id, payload: JSON.stringify(payload) }),
    remove: (id) => request('delete', { id }),
  });
}());
