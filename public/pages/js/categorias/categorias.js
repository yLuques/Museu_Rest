document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  try { await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const placeholder = '/assets/img/sem-imagem.svg';
  const grid = $('#categoryGrid');
  const intro = $('.category-intro');
  const sort = $('#sortCategory');
  const sortWrap = sort?.closest('.sort-control');
  const categorySection = $('.category-grid-section');
  const params = new URLSearchParams(location.search);
  let categories = [];
  let currentCategory = null;
  let currentTerm = '';

  document.querySelectorAll('.category-filters [data-region-filter]').forEach(el => el.remove());
  if (sortWrap) sortWrap.classList.remove('ms-auto');

  function notify(message, type = 'success') { API.showMessage(null, message, type); }

  function categoryCard(category) {
    const hasCover = Boolean(category.imagem_url);
    const image = category.imagem_url || placeholder;
    return `<div class="col-12 col-md-6 col-xl-4">
      <article class="archive-card category-item-card h-100">
        <img class="card-img-top category-cover-image ${hasCover ? 'has-cover' : 'is-placeholder'}" src="${esc(image)}" alt="Capa da categoria ${esc(category.nome)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'">
        <div class="card-body"><span class="muted-label">${Number(category.total_itens || 0)} item(ns)</span><h3 class="card-title">${esc(category.nome)}</h3><p class="card-text">${esc(category.descricao || 'Categoria do acervo.')}</p></div>
        <div class="card-footer d-flex justify-content-between gap-2"><button type="button" class="btn btn-primary btn-sm" data-open-category="${category.id_categoria}">Ver itens</button><div class="d-flex gap-1"><button type="button" class="btn btn-light btn-sm" data-edit-category="${category.id_categoria}" aria-label="Editar categoria"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-light text-danger btn-sm" data-delete-category="${category.id_categoria}" aria-label="Excluir categoria"><i class="bi bi-trash"></i></button></div></div>
      </article>
    </div>`;
  }

  function renderCategories() {
    const ordered = [...categories].sort((a, b) => {
      const result = a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
      return sort?.value === 'za' ? -result : result;
    });
    if (intro) intro.innerHTML = `<span class="section-eyebrow">Classificação do acervo</span><h1 class="page-title">Categorias</h1><p class="page-lead">Selecione uma categoria para consultar os itens cadastrados.</p>`;
    if (grid) grid.innerHTML = ordered.map(categoryCard).join('') || '<div class="col-12"><p class="text-secondary">Nenhuma categoria cadastrada.</p></div>';
    const countLabel = $('#categoryCount');
    if (countLabel) countLabel.textContent = `${ordered.length} categoria(s) cadastrada(s)`;
    const heading = categorySection?.querySelector('.section-heading');
    if (heading) heading.innerHTML = `<div><h2>Todas as categorias</h2><p>Ordenação alfabética.</p></div><button class="btn btn-primary" id="addCategoryButton" type="button"><i class="bi bi-plus-lg me-2"></i>Nova categoria</button>`;
  }

  function itemCard(item) {
    return `<div class="col-12 col-md-6 col-xl-4"><a class="archive-card d-block h-100 text-decoration-none" href="item.html?id_item=${encodeURIComponent(item.id_item)}">
      <img class="card-img-top" src="${esc(API.itemImage(item))}" alt="${esc(item.titulo)}" loading="lazy" onerror="this.src='${placeholder}'">
      <div class="card-body"><span class="muted-label">${esc(item.especializacao?.tipo || 'Item do acervo')} · ${esc(item.status || '')}</span><h3 class="card-title">${esc(item.titulo)}</h3><p class="card-text">${esc(item.descricao || 'Sem descrição cadastrada.')}</p></div>
    </a></div>`;
  }

  function renderPagination(data) {
    let wrap = $('#categoryPagination');
    if (!wrap) {
      wrap = document.createElement('nav');
      wrap.id = 'categoryPagination';
      wrap.className = 'd-flex justify-content-center align-items-center gap-2 mt-4';
      categorySection?.append(wrap);
    }
    const pages = Number(data.total_paginas || 1);
    const current = Number(data.pagina || 1);
    wrap.innerHTML = pages <= 1 ? '' : `<button class="btn btn-outline-primary btn-sm" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''}>Anterior</button><span class="small text-secondary">Página ${current} de ${pages} · ${data.total} item(ns)</span><button class="btn btn-outline-primary btn-sm" data-page="${current + 1}" ${current >= pages ? 'disabled' : ''}>Próxima</button>`;
  }

  async function loadCategory(id, page = 1, term = '') {
    const data = await API.request(`/museu/categoria/${id}/itens?pagina=${page}&limite=6&termo=${encodeURIComponent(term)}`);
    currentCategory = data.categoria;
    currentTerm = term;
    const image = currentCategory.imagem_url || placeholder;
    if (intro) intro.innerHTML = `<div class="category-detail-heading"><img class="category-detail-cover ${currentCategory.imagem_url ? 'has-cover' : 'is-placeholder'}" src="${esc(image)}" alt="Capa da categoria ${esc(currentCategory.nome)}" onerror="this.onerror=null;this.src='${placeholder}'"><div><span class="section-eyebrow">Categoria selecionada</span><h1 class="page-title">${esc(currentCategory.nome)}</h1><p class="page-lead">${esc(currentCategory.descricao || 'Itens vinculados a esta categoria.')}</p></div></div>`;
    const heading = categorySection?.querySelector('.section-heading');
    if (heading) heading.innerHTML = `<div><h2>Itens desta categoria</h2><p>${data.total} registro(s) encontrados.</p></div><div class="d-flex gap-2"><input id="categoryItemSearch" class="form-control form-control-sm" type="search" placeholder="Pesquisar por título..." value="${esc(term)}"><button type="button" id="backCategories" class="btn btn-light btn-sm">Todas as categorias</button></div>`;
    if (grid) grid.innerHTML = (data.dados || []).map(itemCard).join('') || '<div class="col-12"><p class="text-secondary">Nenhum item encontrado nesta categoria.</p></div>';
    const countLabel = $('#categoryCount');
    if (countLabel) countLabel.textContent = `Exibindo ${data.dados?.length || 0} de ${data.total || 0} item(ns)`;
    renderPagination(data);
    if (sortWrap) sortWrap.classList.add('d-none');
    const search = $('#categoryItemSearch');
    let debounce;
    search?.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => loadCategory(id, 1, search.value.trim()).catch(error => notify(error.message, 'danger')), 250);
    });
    $('#backCategories')?.addEventListener('click', () => {
      history.pushState({}, '', 'categorias.html');
      currentCategory = null;
      if (sortWrap) sortWrap.classList.remove('d-none');
      renderCategories();
      $('#categoryPagination')?.remove();
    });
    history.replaceState({}, '', `categorias.html?id_categoria=${id}`);
  }

  function updateCoverPreview(modal) {
    const input = $('#categoryCrudImageUrl', modal);
    const preview = $('#categoryCrudImagePreview', modal);
    if (!input || !preview) return;
    preview.src = input.value.trim() || placeholder;
    preview.onerror = () => { preview.onerror = null; preview.src = placeholder; };
  }

  async function openCategoryForm(category = null) {
    const modalId = 'categoryCrudModal';
    let modal = $('#' + modalId);
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal fade'; modal.id = modalId; modal.tabIndex = -1;
      modal.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h2 class="modal-title h5">Categoria</h2><button class="btn-close" type="button" data-bs-dismiss="modal" aria-label="Fechar"></button></div><form id="categoryCrudForm"><div class="modal-body"><div class="mb-3"><label class="form-label" for="categoryCrudName">Nome *</label><input id="categoryCrudName" class="form-control" maxlength="100" required></div><div class="mb-3"><label class="form-label" for="categoryCrudDescription">Descrição</label><textarea id="categoryCrudDescription" class="form-control" rows="3"></textarea></div><div class="mb-2"><label class="form-label" for="categoryCrudImageUrl">URL da imagem da capa</label><input id="categoryCrudImageUrl" class="form-control" type="url" maxlength="500" placeholder="https://..."><div class="form-text">Use uma URL pública da imagem. A foto será salva como capa da categoria.</div></div><img id="categoryCrudImagePreview" class="taxonomy-cover-preview" src="${placeholder}" alt="Pré-visualização da capa"></div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div></form></div></div>`;
      document.body.append(modal);
      $('#categoryCrudImageUrl', modal).addEventListener('input', () => updateCoverPreview(modal));
      $('#categoryCrudForm', modal).addEventListener('submit', async event => {
        event.preventDefault();
        const id = modal.dataset.id;
        const body = {
          nome: $('#categoryCrudName', modal).value.trim(),
          descricao: $('#categoryCrudDescription', modal).value.trim() || null,
          imagem_url: $('#categoryCrudImageUrl', modal).value.trim() || null
        };
        try {
          await API.request(id ? `/museu/categoria/${id}` : '/museu/categoria', { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
          bootstrap.Modal.getOrCreateInstance(modal).hide();
          categories = (await API.request('/museu/categoria')).dados || [];
          renderCategories();
          notify(id ? 'Categoria atualizada.' : 'Categoria criada.');
        } catch (error) { notify(error.message, 'danger'); }
      });
    }
    modal.dataset.id = category?.id_categoria || '';
    $('.modal-title', modal).textContent = category ? 'Editar categoria' : 'Nova categoria';
    $('#categoryCrudName', modal).value = category?.nome || '';
    $('#categoryCrudDescription', modal).value = category?.descricao || '';
    $('#categoryCrudImageUrl', modal).value = category?.imagem_url || '';
    updateCoverPreview(modal);
    bootstrap.Modal.getOrCreateInstance(modal).show();
  }

  async function deleteCategory(id) {
    const category = categories.find(item => Number(item.id_categoria) === Number(id));
    if (!category || !confirm(`Deseja excluir a categoria "${category.nome}"?`)) return;
    try {
      await API.request(`/museu/categoria/${id}`, { method: 'DELETE' });
      categories = (await API.request('/museu/categoria')).dados || [];
      renderCategories();
      notify('Categoria excluída.');
    } catch (error) { notify(error.message, 'danger'); }
  }

  try {
    const categoryResponse = await API.request('/museu/categoria');
    categories = categoryResponse.dados || [];
    renderCategories();

    sort?.addEventListener('change', renderCategories);
    grid?.addEventListener('click', event => {
      const open = event.target.closest('[data-open-category]');
      const edit = event.target.closest('[data-edit-category]');
      const del = event.target.closest('[data-delete-category]');
      if (open) loadCategory(Number(open.dataset.openCategory)).catch(error => notify(error.message, 'danger'));
      if (edit) openCategoryForm(categories.find(item => Number(item.id_categoria) === Number(edit.dataset.editCategory)));
      if (del) deleteCategory(Number(del.dataset.deleteCategory));
    });
    categorySection?.addEventListener('click', event => {
      if (event.target.closest('#addCategoryButton')) {
        openCategoryForm();
        return;
      }
      const pageButton = event.target.closest('[data-page]');
      if (pageButton && currentCategory) {
        const requestedPage = Number(pageButton.dataset.page);
        if (requestedPage >= 1) loadCategory(currentCategory.id_categoria, requestedPage, currentTerm).catch(error => notify(error.message, 'danger'));
      }
    });
    const requested = params.get('id_categoria');
    if (requested) await loadCategory(Number(requested));
    window.addEventListener('popstate', () => location.reload());
  } catch (error) { API.showMessage(null, error.message); }
});
