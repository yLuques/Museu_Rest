document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      const icon = button.querySelector('i');
      if (icon) icon.className = visible ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  });
  const password = document.getElementById('newPassword');
  const confirmation = document.getElementById('confirmPassword');
  if (!password || !confirmation) return;
  const rules = [
    [document.getElementById('ruleLength'), (value) => value.length >= 8],
    [document.getElementById('ruleNumber'), (value) => /\d/.test(value)],
    [document.getElementById('ruleSymbol'), (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value)]
  ];
  const match = document.getElementById('passwordMatch');
  function refresh() {
    const value = password.value;
    rules.forEach(([element, test]) => {
      if (!element) return;
      const valid = test(value);
      element.classList.toggle('valid', valid);
      const icon = element.querySelector('i');
      if (icon) icon.className = valid ? 'bi bi-check-circle-fill me-1' : 'bi bi-circle me-1';
    });
    if (match) {
      const hasConfirmation = confirmation.value.length > 0;
      match.textContent = !hasConfirmation ? '' : (password.value === confirmation.value ? 'As senhas coincidem.' : 'As senhas ainda não coincidem.');
      match.classList.toggle('valid', hasConfirmation && password.value === confirmation.value);
    }
  }
  password.addEventListener('input', refresh);
  confirmation.addEventListener('input', refresh);
});
