document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('togglePassword');
  const field = document.getElementById('password');
  const icon = document.getElementById('passwordIcon');
  if (!button || !field || !icon) return;
  button.addEventListener('click', () => {
    const visible = field.type === 'password';
    field.type = visible ? 'text' : 'password';
    icon.className = visible ? 'bi bi-eye-slash' : 'bi bi-eye';
    button.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
  });
});
