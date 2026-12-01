document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  let authenticatedUser;
  try { authenticatedUser = await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const form = $('#userRegistrationForm');
  const formHeading = $('.user-form-heading');
  const userSession = $('.user-session');
  let users = [];
  let editingId = null;

  function notify(message, type = 'success') { API.showMessage(null, message, type); }

  // E-mail é obrigatório na API; acrescenta ao formulário mantendo o estilo existente.
  if (!$('#userEmail')) {
    const email = document.createElement('div');
    email.className = 'mb-4';
    email.innerHTML = `<label class="form-label" for="userEmail">E-mail <span class="text-danger">*</span></label><div class="user-input-wrap"><i class="bi bi-envelope"></i><input class="form-control" id="userEmail" name="email" type="email" maxlength="150" placeholder="colaborador@instituicao.org" required></div>`;
    $('#fullName')?.closest('.mb-4')?.after(email);
  }

  // Área de navegação entre listar, adicionar, editar e excluir.
  const mainContainer = $('.user-admin-container');
  const management = document.createElement('section');
  management.className = 'panel-card mb-4';
  management.id = 'userManagementPanel';
  management.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3"><div><span class="section-eyebrow">Contas cadastradas</span><h2 class="h4 mb-0">Gerenciar usuários</h2></div><div class="d-flex flex-wrap gap-2"><button class="btn btn-outline-primary" type="button" id="reloadUsers"><i class="bi bi-arrow-clockwise me-1"></i>Atualizar lista</button><button class="btn btn-primary" type="button" id="newUserButton"><i class="bi bi-person-plus me-1"></i>Adicionar usuário</button></div></div><div id="userCards" class="row g-3"></div><p id="userListEmpty" class="text-secondary d-none mb-0">Nenhum usuário cadastrado.</p>`;
  mainContainer?.prepend(management);

  const formCard = $('.user-form-card');
  if (formCard) formCard.classList.add('d-none');
  if (formHeading) {
    formHeading.querySelector('h1').textContent = 'Cadastrar Novo Usuário';
    const paragraph = formHeading.querySelector('p');
    if (paragraph) paragraph.textContent = 'Informe nome, e-mail e uma senha inicial para o acesso ao sistema.';
  }

  // Esconde o texto que afirmava que a tela era apenas demonstrativa.
  $('.api-future-note')?.remove();
  $('#visualRegisterButton')?.setAttribute('type', 'submit');
  $('#newPassword')?.setAttribute('required', 'required');
  $('#confirmPassword')?.setAttribute('required', 'required');

  const cards = $('#userCards');

  function renderUsers() {
    if (!cards) return;
    cards.innerHTML = users.map(user => `<div class="col-12 col-md-6 col-xl-4"><article class="panel-card h-100"><div class="d-flex align-items-center gap-3 mb-3"><span class="profile-avatar">${esc(user.nome.split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase())}</span><div><h3 class="h6 mb-1">${esc(user.nome)}</h3><small class="text-secondary">${esc(user.email)}</small></div></div><small class="text-secondary d-block mb-3">ID: ${esc(user.id_usuario)}</small><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-sm btn-outline-primary" data-edit-user="${esc(user.id_usuario)}"><i class="bi bi-pencil me-1"></i>Editar</button><button type="button" class="btn btn-sm btn-outline-danger" data-delete-user="${esc(user.id_usuario)}"><i class="bi bi-trash me-1"></i>Excluir</button></div></article></div>`).join('');
    $('#userListEmpty')?.classList.toggle('d-none', users.length > 0);
  }

  async function loadUsers() {
    const result = await API.request('/museu/usuarios');
    users = result.dados || [];
    renderUsers();
  }

  function showForm(mode, user = null) {
    editingId = user?.id_usuario || null;
    formCard?.classList.remove('d-none');
    if (formHeading) {
      formHeading.querySelector('h1').textContent = editingId ? 'Editar Usuário' : 'Cadastrar Novo Usuário';
      formHeading.querySelector('p').textContent = editingId ? 'Atualize nome, e-mail ou defina uma nova senha. Deixe a senha vazia para mantê-la.' : 'Preencha nome, e-mail e senha para criar uma conta.';
    }
    $('#fullName').value = user?.nome || '';
    $('#userEmail').value = user?.email || '';
    $('#newPassword').value = '';
    $('#confirmPassword').value = '';
    $('#newPassword').required = !editingId;
    $('#confirmPassword').required = !editingId;
    $('#visualRegisterButton').innerHTML = editingId ? '<i class="bi bi-check2 me-2"></i>Salvar alterações' : '<i class="bi bi-person-plus me-2"></i>Cadastrar Usuário';
    form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function hideForm() {
    editingId = null;
    formCard?.classList.add('d-none');
    form?.reset();
    $('#newPassword').required = true;
    $('#confirmPassword').required = true;
  }

  $('#newUserButton')?.addEventListener('click', () => showForm('create'));
  $('#reloadUsers')?.addEventListener('click', () => loadUsers().catch(error => notify(error.message, 'danger')));

  cards?.addEventListener('click', async event => {
    const edit = event.target.closest('[data-edit-user]');
    const del = event.target.closest('[data-delete-user]');
    if (edit) {
      const user = users.find(entry => entry.id_usuario === edit.dataset.editUser);
      if (user) showForm('edit', user);
    }
    if (del) {
      const user = users.find(entry => entry.id_usuario === del.dataset.deleteUser);
      if (!user || !confirm(`Deseja excluir o usuário ${user.nome}?`)) return;
      try {
        await API.request(`/museu/usuarios/${encodeURIComponent(user.id_usuario)}`, { method: 'DELETE' });
        if (String(user.id_usuario).toLowerCase() === String(authenticatedUser.id_usuario).toLowerCase()) {
          API.clearToken();
          window.location.replace('../acesso/login.html');
          return;
        }
        notify('Usuário excluído com sucesso.');
        await loadUsers();
      } catch (error) { notify(error.message, 'danger'); }
    }
  });

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const nome = $('#fullName').value.trim();
    const email = $('#userEmail').value.trim();
    const senha = $('#newPassword').value;
    const confirmacao = $('#confirmPassword').value;
    if (!nome || !email) { notify('Preencha nome e e-mail.', 'warning'); return; }
    if ((!editingId || senha) && senha.length < 8) { notify('A senha deve ter pelo menos 8 caracteres.', 'warning'); return; }
    if (senha !== confirmacao) { notify('A confirmação de senha não corresponde.', 'warning'); return; }
    const payload = { nome, email };
    if (senha) payload.senha_usuario = senha;
    const button = $('#visualRegisterButton');
    button.disabled = true;
    try {
      await API.request(editingId ? `/museu/usuarios/${encodeURIComponent(editingId)}` : '/museu/usuarios', {
        method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload)
      });
      notify(editingId ? 'Usuário atualizado.' : 'Usuário cadastrado.');
      hideForm();
      await loadUsers();
    } catch (error) { notify(error.message, 'danger'); }
    finally { button.disabled = false; }
  });

  const cancel = form?.querySelector('.user-cancel-btn');
  if (cancel) {
    cancel.href = '#cancelar';
    cancel.addEventListener('click', event => { event.preventDefault(); hideForm(); });
  }

  document.querySelectorAll('[data-toggle-password]').forEach(button => {
    button.addEventListener('click', () => {
      const input = $('#' + button.dataset.togglePassword);
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

  if (userSession) userSession.textContent = 'Sessão autenticada';
  try { await loadUsers(); } catch (error) { notify(error.message, 'danger'); }
});
