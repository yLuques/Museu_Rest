(() => {
  const API_BASE = '/api';
  const TOKEN_KEY = 'museu_token';
  const USER_KEY = 'museu_usuario';

  class ApiError extends Error {
    constructor(message, status, payload) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.payload = payload;
    }
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
  }

  function saveToken(token, remember = false) {
    clearToken();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  }

  function clearToken() {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getLoginPath() {
    return '../acesso/login.html';
  }

  function clearSessionAndRedirect() {
    clearToken();
    if (!window.location.pathname.endsWith('/pages/acesso/login.html')) {
      window.location.replace(getLoginPath());
    }
  }

  async function request(path, options = {}) {
    const {
      auth = true,
      redirectOnUnauthorized = true,
      ...fetchOptions
    } = options;
    const headers = new Headers(fetchOptions.headers || {});
    headers.set('Accept', 'application/json');
    if (fetchOptions.body && !(fetchOptions.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (auth) {
      const token = getToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }

    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        ...fetchOptions,
        headers,
        cache: 'no-store'
      });
    } catch (error) {
      throw new ApiError('Não foi possível conectar à API. Confira se o servidor Node.js está iniciado.', 0, null);
    }

    if (response.status === 204) return null;

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => ({}))
      : { erro: await response.text().catch(() => 'Resposta inválida do servidor') };

    if (response.status === 401 && redirectOnUnauthorized && auth) {
      clearSessionAndRedirect();
    }

    if (!response.ok) {
      const details = Array.isArray(payload.detalhes)
        ? payload.detalhes.map(item => item.mensagem || item.msg).filter(Boolean).join(' · ')
        : '';
      const message = [payload.erro || payload.mensagem || `Erro HTTP ${response.status}`, details].filter(Boolean).join(': ');
      throw new ApiError(message, response.status, payload);
    }

    return payload;
  }

  function showMessage(target, message, type = 'danger') {
    let element = typeof target === 'string' ? document.querySelector(target) : target;
    if (!element) {
      element = document.createElement('div');
      element.className = 'container page-api-message';
      const main = document.querySelector('main');
      if (main) main.prepend(element);
      else document.body.prepend(element);
    }
    element.innerHTML = '';
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.setAttribute('role', 'alert');
    alert.textContent = message;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn-close';
    close.setAttribute('aria-label', 'Fechar');
    close.addEventListener('click', () => alert.remove());
    alert.append(close);
    element.append(alert);
    return alert;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function formatDate(value) {
    if (!value) return 'Não informada';
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('pt-BR');
  }

  function itemImage(item) {
    const media = Array.isArray(item?.midias)
      ? item.midias.find(entry => {
          const type = String(entry.tipo_midia || '').trim().toLowerCase();
          const url = String(entry.arquivo_url || '').trim();
          const isImageType = /^(imagem|image|foto|fotografia|image\/)/.test(type);
          const isImageExtension = /\.(png|jpe?g|webp|gif|avif|bmp|svg)(?:[?#].*)?$/i.test(url);
          return Boolean(url) && (isImageType || isImageExtension);
        })
      : null;

    // Categoria e coleção não têm mídia própria; somente itens usam esta função.
    return media?.arquivo_url || '/assets/img/sem-imagem.svg';
  }

  function initials(name) {
    return String(name || 'Usuário').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
  }

  function renderHeaderUser(user) {
    const name = user?.nome || user?.email || 'Usuário';
    document.querySelectorAll('.profile-copy strong, [data-user-name]').forEach(element => {
      element.textContent = name;
    });
    document.querySelectorAll('.profile-copy span').forEach(element => {
      element.textContent = user?.email || 'Usuário autenticado';
    });
    document.querySelectorAll('.profile-avatar').forEach(element => {
      element.textContent = initials(name);
    });
    document.querySelectorAll('[data-home-greeting]').forEach(element => {
      element.textContent = `Bem-vindo, ${name}.`;
    });
    document.querySelectorAll('[data-logout], .logout-link').forEach(link => {
      link.setAttribute('href', '#sair');
      link.addEventListener('click', event => {
        event.preventDefault();
        clearToken();
        window.location.replace(getLoginPath());
      }, { once: true });
    });
  }

  async function requireAuth() {
    if (!getToken()) {
      clearSessionAndRedirect();
      throw new ApiError('Sessão não encontrada.', 401, null);
    }
    const cached = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    if (cached) {
      try { renderHeaderUser(JSON.parse(cached)); } catch (_) { /* cache inválido será atualizado abaixo */ }
    }
    try {
      const user = await request('/auth/me');
      const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
      storage.setItem(USER_KEY, JSON.stringify(user));
      renderHeaderUser(user);
      return user;
    } catch (error) {
      if (error.status === 401) clearSessionAndRedirect();
      throw error;
    }
  }

  window.MuseuAPI = {
    request,
    requireAuth,
    getToken,
    saveToken,
    clearToken,
    showMessage,
    escapeHTML,
    formatDate,
    itemImage,
    renderHeaderUser,
    ApiError
  };
})();
