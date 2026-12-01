document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  const Form = window.MuseuItemForm;
  try { await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const listSection = document.createElement('section');
  listSection.id = 'collectionsListSection';
  listSection.className = 'section-block';
  listSection.innerHTML = `<div class="section-heading"><div><span class="section-eyebrow">Acervo institucional</span><h1 class="page-title">Coleções</h1><p class="page-lead">Selecione uma coleção para consultar e administrar os itens vinculados.</p></div><a class="btn btn-primary" href="cadastro-peca.html"><i class="bi bi-plus-lg me-2"></i>Nova peça</a></div><div id="collectionsListGrid" class="row g-3 g-xl-4"></div><p id="collectionsListEmpty" class="text-secondary d-none">Nenhuma coleção cadastrada.</p>`;
  const hero = $('.collection-hero');
  const catalog = $('.collection-catalog');
  if (hero) hero.before(listSection);
  if (hero) hero.classList.add('d-none');
  if (catalog) catalog.classList.add('d-none');

  let collections = [];
  let categories = [];
  let currentCollection = null;
  let currentItems = [];
  let currentPage = 1;
  let currentTerm = '';
  let searchTimer = null;
  let selectedItem = null;
  let editCollectionModal;
  let editItemModal;
  let unlinkModal;

  function notify(message, type = 'success') { API.showMessage(null, message, type); }

  function addDeleteCollectionModal() {
    if ($('#deleteCollectionModal')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="modal fade" id="deleteCollectionModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-sm"><div class="modal-content"><div class="modal-header"><h2 class="modal-title fs-5">Excluir coleção</h2><button class="btn-close" data-bs-dismiss="modal" type="button"></button></div><div class="modal-body">Deseja excluir <strong id="deleteCollectionName"></strong>? Os itens do acervo serão preservados, mas perderão o vínculo com esta coleção.</div><div class="modal-footer"><button class="btn btn-light" data-bs-dismiss="modal" type="button">Cancelar</button><button class="btn btn-danger" id="confirmDeleteCollection" type="button">Excluir coleção</button></div></div></div></div>`);
  }

  function makeCollectionCard(collection) {
    const cover = collection.imagem_url || '/assets/img/sem-imagem.svg';
    const hasCover = Boolean(collection.imagem_url);
    return `<div class="col-12 col-md-6 col-xl-4">
      <article class="archive-card category-item-card collection-list-card h-100">
        <img class="card-img-top collection-cover-image ${hasCover ? 'has-cover' : 'is-placeholder'}" src="${esc(cover)}" alt="Capa da coleção ${esc(collection.titulo)}" loading="lazy" onerror="this.onerror=null;this.src='/assets/img/sem-imagem.svg'">
        <div class="card-body">
          <span class="muted-label">${Number(collection.total_itens || 0)} item(ns) vinculados</span>
          <h3 class="card-title">${esc(collection.titulo)}</h3>
          <p class="card-text">${esc(collection.descricao || 'Sem descrição cadastrada.')}</p>
          <small class="text-secondary">${collection.data_cadastro ? `Cadastrada em ${esc(API.formatDate(collection.data_cadastro))}` : 'Cadastro anterior à ordenação por data'}</small>
        </div>
        <div class="card-footer d-flex justify-content-end">
          <button class="btn btn-primary btn-sm" type="button" data-collection-id="${collection.id_colecao}">Abrir coleção <i class="bi bi-arrow-right ms-1"></i></button>
        </div>
      </article>
    </div>`;
  }

  function renderCollectionList() {
    const grid = $('#collectionsListGrid');
    if (!grid) return;
    grid.innerHTML = collections.map(makeCollectionCard).join('');
    $('#collectionsListEmpty')?.classList.toggle('d-none', collections.length > 0);
  }

  function setListMode() {
    currentCollection = null;
    listSection.classList.remove('d-none');
    hero?.classList.add('d-none');
    catalog?.classList.add('d-none');
    const url = new URL(window.location.href);
    url.searchParams.delete('id_colecao');
    history.replaceState({}, '', url);
  }

  function updateDetailHeader(collection) {
    const title = $('.collection-hero .page-title');
    const lead = $('.collection-hero .page-lead');
    if (title) title.textContent = collection.titulo;
    if (lead) lead.textContent = collection.descricao || 'Coleção cadastrada no acervo institucional.';
    const breadcrumb = $('.breadcrumb-item.active');
    if (breadcrumb) breadcrumb.textContent = collection.titulo;
    const count = $('.collection-hero .collection-stat strong');
    if (count) count.textContent = String(collection.total_itens || 0);
    const heroImage = $('#collectionHeroImage');
    if (heroImage) {
      heroImage.src = collection.imagem_url || '/assets/img/sem-imagem.svg';
      heroImage.alt = `Capa da coleção ${collection.titulo || ''}`;
      heroImage.classList.toggle('has-cover', Boolean(collection.imagem_url));
      heroImage.classList.toggle('is-placeholder', !collection.imagem_url);
      heroImage.onerror = () => { heroImage.onerror = null; heroImage.src = '/assets/img/sem-imagem.svg'; };
    }
  }

  function itemCard(item, index) {
    return `<div class="col-12 col-md-6 col-xl-4 catalog-card-wrap" data-title="${esc(item.titulo.toLocaleLowerCase('pt-BR'))}">
      <article class="archive-card collection-item-card position-relative">
        <img class="card-img-top" src="${esc(API.itemImage(item))}" alt="${esc(item.titulo)}" loading="lazy" onerror="this.src='/assets/img/sem-imagem.svg'">
        <div class="card-body"><span class="muted-label">Item · ${String(index + 1).padStart(3, '0')} · ${esc(item.Categoria || 'Sem categoria')}</span><h3 class="card-title mt-2">${esc(item.titulo)}</h3><p class="card-text">${esc(item.descricao || 'Sem descrição cadastrada.')}</p><a class="stretched-link" href="item.html?id_item=${item.id_item}" aria-label="Abrir ${esc(item.titulo)}"></a></div>
        <div class="card-footer d-flex align-items-center justify-content-end gap-2"><button class="btn btn-sm btn-light edit-item-btn position-relative" type="button" data-item-id="${item.id_item}"><i class="bi bi-pencil me-1"></i>Editar</button><button class="btn btn-sm btn-danger-soft delete-item-btn position-relative" type="button" data-item-id="${item.id_item}" data-title="${esc(item.titulo)}"><i class="bi bi-link-45deg me-1"></i>Desvincular</button></div>
      </article></div>`;
  }

  function renderCollectionPagination(result) {
    let nav = $('#collectionPagination');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'collectionPagination';
      nav.className = 'd-flex flex-wrap align-items-center justify-content-center gap-2 mt-4';
      $('#collectionItems')?.after(nav);
    }

    const pages = Number(result.total_paginas || 1);
    const page = Number(result.pagina || 1);
    nav.innerHTML = pages <= 1 ? '' : `
      <button class="btn btn-outline-primary btn-sm" type="button" data-collection-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Anterior</button>
      <span class="small text-secondary">Página ${page} de ${pages} · ${result.total} item(ns)</span>
      <button class="btn btn-outline-primary btn-sm" type="button" data-collection-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Próxima</button>`;
  }

  async function loadCollection(id, term = '', page = 1) {
    currentTerm = term;
    const params = new URLSearchParams({ termo: term, pagina: String(page), limite: '9' });
    const result = await API.request(`/museu/colecao/${id}/itens?${params.toString()}`);
    currentCollection = result.colecao;
    currentItems = result.dados || [];
    currentPage = Number(result.pagina || 1);
    updateDetailHeader({ ...currentCollection, total_itens: result.total });
    $('#collectionItems').innerHTML = currentItems.map(itemCard).join('');
    $('#collectionEmpty')?.classList.toggle('d-none', currentItems.length > 0);
    if (!currentItems.length && $('#collectionEmpty')) {
      const message = $('#collectionEmpty').querySelector('p');
      if (message) message.textContent = term
        ? 'Nenhuma peça corresponde ao título pesquisado.'
        : 'Esta coleção ainda não possui itens vinculados.';
    }
    renderCollectionPagination(result);
  }

  async function openCollection(id) {
    const collection = collections.find(entry => Number(entry.id_colecao) === Number(id)) || await API.request(`/museu/colecao/${id}`);
    currentCollection = collection;
    listSection.classList.add('d-none');
    hero?.classList.remove('d-none');
    catalog?.classList.remove('d-none');
    updateDetailHeader(collection);
    if ($('#collectionItems')) $('#collectionItems').innerHTML = '<p class="text-secondary">Carregando itens da coleção...</p>';
    const url = new URL(window.location.href);
    url.searchParams.set('id_colecao', id);
    history.replaceState({}, '', url);
    await loadCollection(id);
  }

  function updateCollectionCoverPreview() {
    const input = $('#collectionImageUrl');
    const preview = $('#collectionImagePreview');
    if (!input || !preview) return;
    preview.src = input.value.trim() || '/assets/img/sem-imagem.svg';
    preview.onerror = () => { preview.onerror = null; preview.src = '/assets/img/sem-imagem.svg'; };
  }

  function prepareEditCollection() {
    if (!currentCollection) return;
    $('#collectionName').value = currentCollection.titulo || '';
    $('#collectionDescription').value = currentCollection.descricao || '';
    $('#collectionImageUrl').value = currentCollection.imagem_url || '';
    updateCollectionCoverPreview();
    editCollectionModal = editCollectionModal || bootstrap.Modal.getOrCreateInstance($('#editCollectionModal'));
    editCollectionModal.show();
  }

  async function openEditItem(id) {
    selectedItem = currentItems.find(item => Number(item.id_item) === Number(id));
    if (!selectedItem) return;
    const form = $('#editItemForm');
    const body = $('.modal-body', form);
    const type = selectedItem.especializacao?.tipo || '';
    const specialist = selectedItem.especializacao?.dados || {};
    body.innerHTML = `<div class="mb-3"><label class="form-label" for="editItemTitle">Título *</label><input id="editItemTitle" class="form-control" required maxlength="200" value="${esc(selectedItem.titulo)}"></div>
      <div class="mb-3"><label class="form-label" for="editItemDescription">Descrição</label><textarea id="editItemDescription" class="form-control" rows="3">${esc(selectedItem.descricao)}</textarea></div>
      <div class="row g-3"><div class="col-md-6"><label class="form-label" for="editItemCategory">Categoria *</label><select id="editItemCategory" class="form-select" required>${categories.map(c => `<option value="${c.id_categoria}" ${Number(c.id_categoria) === Number(selectedItem.id_categoria) ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
      <div class="col-md-6"><label class="form-label" for="editItemStatus">Status *</label><select id="editItemStatus" class="form-select"><option ${selectedItem.status === 'Disponível' ? 'selected' : ''}>Disponível</option><option ${selectedItem.status === 'Indisponível' ? 'selected' : ''}>Indisponível</option></select></div>
      <div class="col-md-6"><label class="form-label" for="editItemOrigin">Origem</label><input id="editItemOrigin" class="form-control" value="${esc(selectedItem.origem)}"></div>
      <div class="col-md-6"><label class="form-label" for="editItemDate">Data de aquisição</label><input id="editItemDate" type="date" class="form-control" value="${esc(String(selectedItem.data_aquisicao || '').slice(0,10))}"></div>
      <div class="col-12"><label class="form-label" for="editItemCondition">Estado de conservação</label><input id="editItemCondition" class="form-control" maxlength="50" value="${esc(selectedItem.estado_conservacao)}"></div>
      <div class="col-12"><label class="form-label" for="editItemMediaUrl">URL da imagem principal</label><input id="editItemMediaUrl" type="url" maxlength="500" class="form-control" value="${esc(selectedItem.midias?.[0]?.arquivo_url || '')}" placeholder="https://..."><small class="form-text">Informe uma URL pública para atualizar ou adicionar a imagem principal.</small></div>
      <div class="col-12"><label class="form-label" for="editItemCollections">Coleções vinculadas</label><select id="editItemCollections" class="form-select" multiple size="${Math.min(4, Math.max(2, collections.length))}">${collections.map(c => `<option value="${c.id_colecao}" ${(selectedItem.colecoes || []).some(sc => Number(sc.id_colecao) === Number(c.id_colecao)) ? 'selected' : ''}>${esc(c.titulo)}</option>`).join('')}</select><div class="form-text">Use Ctrl (Windows) ou Command (Mac) para selecionar mais de uma coleção.</div></div></div>
      ${type ? `<hr><h3 class="h6">Especialização: ${esc(type)}</h3><div id="editSpecializationFields">${Form.specializationFields(type, specialist)}</div>` : '<p class="small text-secondary mt-3">Este item não possui especialização cadastrada.</p>'}`;
    if (type === 'partitura') {
      try {
        await Form.fillMusicSelect(form, specialist.id_musica);
      } catch (error) {
        notify(`Não foi possível carregar as músicas: ${error.message}`, 'warning');
      }
    }
    editItemModal = editItemModal || bootstrap.Modal.getOrCreateInstance($('#editItemModal'));
    editItemModal.show();
  }

  async function saveEditItem(event) {
    event.preventDefault();
    if (!selectedItem) return;
    const type = selectedItem.especializacao?.tipo || '';
    const acervo = {
      id_categoria: Number($('#editItemCategory').value),
      titulo: $('#editItemTitle').value.trim(),
      descricao: $('#editItemDescription').value.trim() || null,
      origem: $('#editItemOrigin').value.trim() || null,
      data_aquisicao: $('#editItemDate').value || null,
      estado_conservacao: $('#editItemCondition').value.trim() || null,
      status: $('#editItemStatus').value
    };
    const ids_colecao = [...$('#editItemCollections').selectedOptions].map(option => Number(option.value));
    const specialty = type ? Form.readSpecialization(type, $('#editItemForm')) : {};
    try {
      // A rota genérica identifica a especialização pelo objeto enviado no JSON.
      const updatePath = `/museu/acervo/${selectedItem.id_item}`;
      await API.request(updatePath, {
        method: 'PUT', body: JSON.stringify({ acervo, ...specialty, ids_colecao })
      });
      const mediaUrl = $('#editItemMediaUrl').value.trim();
      let mediaWarning = '';
      if (mediaUrl) {
        const existingMedia = selectedItem.midias?.[0];
        const mediaBody = {
          tipo_midia: existingMedia?.tipo_midia || 'Imagem',
          arquivo_url: mediaUrl,
          descricao: existingMedia?.descricao || `Imagem principal de ${acervo.titulo}`
        };
        try {
          await API.request(existingMedia ? `/museu/midia/${existingMedia.id_midia}` : `/museu/midia/${selectedItem.id_item}`, {
            method: existingMedia ? 'PUT' : 'POST',
            body: JSON.stringify(mediaBody)
          });
        } catch (mediaError) {
          mediaWarning = ` Os dados do item foram atualizados, mas a imagem não foi salva: ${mediaError.message}`;
        }
      }
      editItemModal.hide();
      await loadCollection(currentCollection.id_colecao, $('#collectionSearchInput').value.trim());
      notify(`Item atualizado com sucesso.${mediaWarning}`, mediaWarning ? 'warning' : 'success');
    } catch (error) { notify(error.message, 'danger'); }
  }

  function openUnlink(id, title) {
    selectedItem = currentItems.find(item => Number(item.id_item) === Number(id));
    $('#deleteItemName').textContent = title || selectedItem?.titulo || 'este item';
    unlinkModal = unlinkModal || bootstrap.Modal.getOrCreateInstance($('#deleteItemModal'));
    unlinkModal.show();
  }

  async function confirmUnlink() {
    if (!selectedItem || !currentCollection) return;
    try {
      await API.request(`/museu/colecaoitem/${currentCollection.id_colecao}/${selectedItem.id_item}`, { method: 'DELETE' });
      unlinkModal.hide();
      await loadCollection(currentCollection.id_colecao, $('#collectionSearchInput').value.trim());
      const collectionRefresh = await API.request('/museu/colecao');
      collections = collectionRefresh.dados || [];
      notify('Item desvinculado da coleção. O registro principal do acervo foi preservado.');
    } catch (error) { notify(error.message, 'danger'); }
  }

  function addCollectionDeleteButton() {
    const actions = $('.collection-hero-actions');
    if (!actions || $('#deleteCurrentCollection')) return;

    const button = document.createElement('button');
    button.id = 'deleteCurrentCollection';
    button.type = 'button';
    button.className = 'btn btn-outline-danger';
    button.innerHTML = '<i class="bi bi-trash me-2"></i>Excluir coleção';
    actions.append(button);

    button.addEventListener('click', () => {
      if (!currentCollection) return;
      $('#deleteCollectionName').textContent = currentCollection.titulo || '';
      bootstrap.Modal.getOrCreateInstance($('#deleteCollectionModal')).show();
    });
  }

  try {
    const [collectionResponse, categoryResponse] = await Promise.all([
      API.request('/museu/colecao'), API.request('/museu/categoria')
    ]);
    collections = collectionResponse.dados || [];
    categories = categoryResponse.dados || [];
    // A listagem de coleções não precisa baixar o acervo inteiro.
    currentItems = [];
    // Criar o modal antes de conectar o botão que o abre.
    addDeleteCollectionModal();
    addCollectionDeleteButton();
    renderCollectionList();

    $('#collectionsListGrid')?.addEventListener('click', async event => {
      const card = event.target.closest('[data-collection-id]');
      if (!card) return;
      try { await openCollection(Number(card.dataset.collectionId)); } catch (error) { notify(error.message, 'danger'); }
    });

    const requestedId = new URLSearchParams(window.location.search).get('id_colecao');
    if (requestedId) await openCollection(Number(requestedId));

    const backButton = document.createElement('button');
    backButton.className = 'btn btn-light mb-3';
    backButton.type = 'button';
    backButton.innerHTML = '<i class="bi bi-arrow-left me-2"></i>Todas as coleções';
    hero?.prepend(backButton);
    backButton.addEventListener('click', setListMode);

    const editCollectionButton = [...document.querySelectorAll('.collection-hero button')].find(button => button.textContent.toLowerCase().includes('editar coleção'));
    editCollectionButton?.addEventListener('click', prepareEditCollection);
    $('#collectionImageUrl')?.addEventListener('input', updateCollectionCoverPreview);

    $('#editCollectionForm')?.addEventListener('submit', async event => {
      event.preventDefault();
      if (!currentCollection) return;
      try {
        const result = await API.request(`/museu/colecao/${currentCollection.id_colecao}`, {
          method: 'PUT',
          body: JSON.stringify({
            titulo: $('#collectionName').value.trim(),
            descricao: $('#collectionDescription').value.trim() || null,
            imagem_url: $('#collectionImageUrl').value.trim() || null
          })
        });
        currentCollection = result.dados;
        updateDetailHeader(currentCollection);
        editCollectionModal.hide();
        collections = (await API.request('/museu/colecao')).dados || [];
        renderCollectionList();
        notify('Coleção atualizada com sucesso.');
      } catch (error) { notify(error.message, 'danger'); }
    });

    $('#confirmDeleteCollection')?.addEventListener('click', async () => {
      if (!currentCollection) return;
      try {
        await API.request(`/museu/colecao/${currentCollection.id_colecao}`, { method: 'DELETE' });
        bootstrap.Modal.getOrCreateInstance($('#deleteCollectionModal')).hide();
        collections = (await API.request('/museu/colecao')).dados || [];
        renderCollectionList(); setListMode();
        notify('Coleção excluída. Os itens do acervo foram preservados.');
      } catch (error) { notify(error.message, 'danger'); }
    });

    $('#collectionSearchInput')?.addEventListener('input', event => {
      if (!currentCollection) return;
      clearTimeout(searchTimer);
      const term = event.target.value.trim();
      searchTimer = setTimeout(() => {
        loadCollection(currentCollection.id_colecao, term, 1)
          .catch(error => notify(error.message, 'danger'));
      }, 280);
    });

    $('#clearCollectionSearch')?.addEventListener('click', async () => {
      $('#collectionSearchInput').value = '';
      if (currentCollection) await loadCollection(currentCollection.id_colecao);
    });

    catalog?.addEventListener('click', event => {
      const pageButton = event.target.closest('[data-collection-page]');
      if (pageButton && currentCollection) {
        const page = Number(pageButton.dataset.collectionPage);
        if (page > 0) loadCollection(currentCollection.id_colecao, currentTerm, page).catch(error => notify(error.message, 'danger'));
        return;
      }
      if (!event.target.closest('#collectionItems')) return;
      const edit = event.target.closest('.edit-item-btn');
      const unlink = event.target.closest('.delete-item-btn');
      if (edit) { event.preventDefault(); event.stopPropagation(); openEditItem(Number(edit.dataset.itemId)); }
      if (unlink) { event.preventDefault(); event.stopPropagation(); openUnlink(Number(unlink.dataset.itemId), unlink.dataset.title); }
    });
    $('#editItemForm')?.addEventListener('submit', saveEditItem);
    $('#confirmDeleteItem')?.addEventListener('click', confirmUnlink);
  } catch (error) {
    API.showMessage(null, error.message);
  }
});
