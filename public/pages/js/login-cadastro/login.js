document.addEventListener('DOMContentLoaded', () => {
  const API = window.MuseuAPI;
  const form = document.getElementById('loginForm');
  const toggle = document.getElementById('togglePassword');
  const password = document.getElementById('password');
  const icon = document.getElementById('passwordIcon');
  const identifier = document.getElementById('identifier');

  if (toggle && password && icon) {
    toggle.addEventListener('click', () => {
      const visible = password.type === 'password';
      password.type = visible ? 'text' : 'password';
      icon.className = visible ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  }

  if (!form) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    const email = identifier.value.trim();
    const senha_usuario = password.value;
    let alertBox = form.querySelector('[data-login-error]');
    if (!alertBox) {
      alertBox = document.createElement('div');
      alertBox.dataset.loginError = 'true';
      alertBox.className = 'alert alert-danger d-none';
      alertBox.setAttribute('role', 'alert');
      form.prepend(alertBox);
    }
    alertBox.classList.add('d-none');
    if (!email || !senha_usuario) {
      alertBox.textContent = 'Informe o e-mail e a senha.';
      alertBox.classList.remove('d-none');
      return;
    }
    button.disabled = true;
    button.dataset.originalText = button.innerHTML;
    button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Entrando...';
    try {
      const result = await API.request('/auth/login', {
        method: 'POST',
        auth: false,
        redirectOnUnauthorized: false,
        body: JSON.stringify({ email, senha_usuario })
      });
      API.saveToken(result.token, document.getElementById('rememberMe')?.checked === true);
      window.location.replace('../acervo/index.html');
    } catch (error) {
      alertBox.textContent = error.message || 'Não foi possível realizar o login.';
      alertBox.classList.remove('d-none');
    } finally {
      button.disabled = false;
      button.innerHTML = button.dataset.originalText || '<i class="bi bi-box-arrow-in-right me-2"></i>Entrar no Acervo';
    }
  });
});
