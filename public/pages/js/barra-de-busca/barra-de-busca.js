document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  try { await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const searchInput = $('#quickSearch');
  const searchButton = $('#searchButton');
  const resultsPanel = $('#instantResults');
  const quickGrid = $('#quickResultsGrid');
  const empty = $('#searchEmpty');
  const caption = $('#resultsCaption');
  const activeFilters = $('.active-filters');
  const filtersForm = $('#filtersForm');
  const selected = { categories: new Set(), collections: new Set() };
  let categories = [];
  let collections = [];
  let searchTimer = null;
  let searchRequestNumber = 0;

  const placeholder = '/assets/img/sem-imagem.svg';

  function setGridMessage(target, text) {
    if (target) target.innerHTML = `<div class="col-12"><p class="text-secondary mb-0">${esc(text)}</p></div>`;
  }

  function itemCard(item, quick = false) {
    const image = API.itemImage(item);
    return `<div class="col-12 col-md-6 col-xl-4">
      <article class="archive-card h-100 position-relative">
        <img class="card-img-top" src="${esc(image)}" alt="${esc(item.titulo)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'">
        <div class="card-body">
          <span class="muted-label">${esc(item.Categoria || 'Sem categoria')} · ${esc(item.especializacao?.tipo || 'Item do acervo')}</span>
          <h3 class="card-title">${esc(item.titulo)}</h3>
          <p class="card-text">${esc(item.descricao || 'Sem descrição cadastrada.')}</p>
          <a class="stretched-link" href="item.html?id_item=${encodeURIComponent(item.id_item)}" aria-label="Abrir ${esc(item.titulo)}"></a>
        </div>
      </article>
    </div>`;
  }

  function renderCollections(error = '') {
    const grid = $('#homeCollectionsGrid');
    if (!grid) return;
    if (error) return setGridMessage(grid, `Não foi possível carregar as coleções: ${error}`);
    if (!collections.length) return setGridMessage(grid, 'Nenhuma coleção cadastrada.');

    grid.innerHTML = collections.slice(0, 3).map(collection => `
      <div class="col-12 col-md-6 col-xl-4">
        <article class="archive-card home-collection-card h-100">
          <img class="card-img-top collection-cover-image ${collection.imagem_url ? 'has-cover' : 'is-placeholder'}" src="${esc(collection.imagem_url || placeholder)}" alt="Capa da coleção ${esc(collection.titulo)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'">
          <div class="card-body">
            <span class="muted-label">${Number(collection.total_itens || 0)} item(ns)</span>
            <h3 class="card-title">${esc(collection.titulo)}</h3>
            <p class="card-text">${esc(collection.descricao || 'Coleção cadastrada no acervo.')}</p>
            <a class="stretched-link" href="colecoes.html?id_colecao=${encodeURIComponent(collection.id_colecao)}" aria-label="Abrir coleção ${esc(collection.titulo)}"></a>
          </div>
        </article>
      </div>`).join('');
  }

  function renderCategories(error = '') {
    const grid = $('#homeCategoriesGrid');
    if (!grid) return;
    if (error) return setGridMessage(grid, `Não foi possível carregar as categorias: ${error}`);
    if (!categories.length) return setGridMessage(grid, 'Nenhuma categoria cadastrada.');

    grid.innerHTML = categories.slice(0, 6).map(category => `
      <div class="col-12 col-md-6 col-xl-4">
        <article class="archive-card category-item-card h-100">
          <img class="card-img-top category-cover-image ${category.imagem_url ? 'has-cover' : 'is-placeholder'}" src="${esc(category.imagem_url || placeholder)}" alt="Capa da categoria ${esc(category.nome)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'">
          <div class="card-body">
            <span class="muted-label">${Number(category.total_itens || 0)} item(ns)</span>
            <h3 class="card-title">${esc(category.nome)}</h3>
            <p class="card-text">${esc(category.descricao || 'Categoria do acervo.')}</p>
            <a class="stretched-link" href="categorias.html?id_categoria=${encodeURIComponent(category.id_categoria)}" aria-label="Abrir categoria ${esc(category.nome)}"></a>
          </div>
        </article>
      </div>`).join('');
  }

  function renderRecentItems(items, error = '') {
    const grid = $('#homeRecentGrid');
    if (!grid) return;
    if (error) return setGridMessage(grid, `Não foi possível carregar os itens: ${error}`);
    grid.innerHTML = items.length
      ? items.slice(0, 6).map(item => itemCard(item)).join('')
      : '<div class="col-12"><p class="text-secondary">Nenhum item cadastrado no acervo.</p></div>';
  }

  function renderFilterOptions() {
    const host = $('#filtersDynamicContent');
    if (!host) return;
    host.innerHTML = `
      <div class="mb-4">
        <h3 class="filter-group-title">Categorias</h3>
        <div class="row g-2">${categories.map(category => `
          <div class="col-12 col-md-6"><label class="form-check">
            <input class="form-check-input" type="checkbox" name="categoryFilter" value="${category.id_categoria}" ${selected.categories.has(String(category.id_categoria)) ? 'checked' : ''}>
            <span class="form-check-label">${esc(category.nome)}</span>
          </label></div>`).join('') || '<p class="text-secondary">Nenhuma categoria cadastrada.</p>'}</div>
      </div>
      <div>
        <h3 class="filter-group-title">Coleções</h3>
        <div class="row g-2">${collections.map(collection => `
          <div class="col-12 col-md-6"><label class="form-check">
            <input class="form-check-input" type="checkbox" name="collectionFilter" value="${collection.id_colecao}" ${selected.collections.has(String(collection.id_colecao)) ? 'checked' : ''}>
            <span class="form-check-label">${esc(collection.titulo)}</span>
          </label></div>`).join('') || '<p class="text-secondary">Nenhuma coleção cadastrada.</p>'}</div>
      </div>`;
  }

  function renderFilterChips() {
    if (!activeFilters) return;
    const chips = [
      ...[...selected.categories].map(id => ({ kind: 'categories', id, label: categories.find(c => String(c.id_categoria) === id)?.nome || 'Categoria' })),
      ...[...selected.collections].map(id => ({ kind: 'collections', id, label: collections.find(c => String(c.id_colecao) === id)?.titulo || 'Coleção' }))
    ];
    activeFilters.innerHTML = chips.map(chip => `
      <span class="filter-chip"><span>${esc(chip.label)}</span>
        <button class="remove-chip" type="button" data-kind="${chip.kind}" data-id="${chip.id}" aria-label="Remover filtro"><i class="bi bi-x"></i></button>
      </span>`).join('');
    const count = $('.filter-count');
    if (count) count.textContent = String(chips.length);
  }

  function hideSearchResults() {
    if (quickGrid) quickGrid.innerHTML = '';
    empty?.classList.add('d-none');
    resultsPanel?.classList.add('d-none');
    if (caption) caption.textContent = 'Digite um termo ou selecione filtros para consultar o acervo.';
  }

  async function runSearch() {
    const term = (searchInput?.value || '').trim();
    const hasFilters = selected.categories.size > 0 || selected.collections.size > 0;
    if (!term && !hasFilters) {
      hideSearchResults();
      return;
    }

    const requestNumber = ++searchRequestNumber;
    resultsPanel?.classList.remove('d-none');
    if (quickGrid) quickGrid.innerHTML = '<div class="col-12"><p class="text-secondary">Pesquisando no acervo...</p></div>';
    empty?.classList.add('d-none');
    if (caption) caption.textContent = term ? `Pesquisando por “${term}”...` : 'Aplicando filtros...';

    const params = new URLSearchParams({ q: term, limite: '24' });
    if (selected.categories.size) params.set('categorias', [...selected.categories].join(','));
    if (selected.collections.size) params.set('colecoes', [...selected.collections].join(','));

    try {
      const response = await API.request(`/museu/acervo/buscar?${params.toString()}`);
      if (requestNumber !== searchRequestNumber) return;
      const results = response.dados || [];
      if (quickGrid) quickGrid.innerHTML = results.map(item => itemCard(item, true)).join('');
      if (caption) caption.textContent = term
        ? `${response.total || results.length} resultado(s) para “${term}”`
        : `${response.total || results.length} resultado(s) para os filtros selecionados`;
      empty?.classList.toggle('d-none', results.length > 0);
      if (!results.length && empty) empty.textContent = 'Nenhum item corresponde à pesquisa ou aos filtros selecionados.';
    } catch (error) {
      if (requestNumber !== searchRequestNumber) return;
      setGridMessage(quickGrid, error.message);
    }
  }

  function scheduleSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 280);
  }

  async function loadSection(path, label) {
    try {
      return await API.request(path);
    } catch (error) {
      console.error(`${label}:`, error);
      return { dados: [], __erro: error.message };
    }
  }

  try {
    const [collectionResponse, categoryResponse, recentResponse] = await Promise.all([
      loadSection('/museu/colecao', 'Não foi possível carregar as coleções'),
      loadSection('/museu/categoria', 'Não foi possível carregar as categorias'),
      loadSection('/museu/acervo/recentes?limite=6', 'Não foi possível carregar os itens recentes')
    ]);

    collections = collectionResponse.dados || [];
    categories = categoryResponse.dados || [];

    renderCollections(collectionResponse.__erro || '');
    renderCategories(categoryResponse.__erro || '');
    renderRecentItems(recentResponse.dados || [], recentResponse.__erro || '');
    renderFilterOptions();
    renderFilterChips();
    hideSearchResults();

    searchInput?.addEventListener('input', scheduleSearch);
    $('#searchForm')?.addEventListener('submit', event => {
      event.preventDefault();
      clearTimeout(searchTimer);
      runSearch();
      if (resultsPanel && !resultsPanel.classList.contains('d-none')) {
        resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    searchButton?.addEventListener('click', () => { clearTimeout(searchTimer); runSearch(); });
    $('#clearSearch')?.addEventListener('click', () => {
      searchInput.value = '';
      runSearch();
      searchInput.focus();
    });
    $('#hideResults')?.addEventListener('click', () => resultsPanel?.classList.add('d-none'));

    filtersForm?.addEventListener('submit', event => {
      event.preventDefault();
      selected.categories = new Set([...filtersForm.querySelectorAll('[name="categoryFilter"]:checked')].map(input => input.value));
      selected.collections = new Set([...filtersForm.querySelectorAll('[name="collectionFilter"]:checked')].map(input => input.value));
      renderFilterChips();
      bootstrap.Modal.getOrCreateInstance($('#filtersModal')).hide();
      runSearch();
    });

    $('#clearFilters')?.addEventListener('click', () => {
      selected.categories.clear();
      selected.collections.clear();
      renderFilterOptions();
      renderFilterChips();
      bootstrap.Modal.getOrCreateInstance($('#filtersModal')).hide();
      runSearch();
    });

    activeFilters?.addEventListener('click', event => {
      const button = event.target.closest('[data-kind]');
      if (!button) return;
      selected[button.dataset.kind].delete(button.dataset.id);
      renderFilterChips();
      renderFilterOptions();
      runSearch();
    });
  } catch (error) {
    API.showMessage(null, error.message);
  }
});
