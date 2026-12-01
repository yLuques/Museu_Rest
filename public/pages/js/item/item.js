document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  const Form = window.MuseuItemForm;
  try { await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const main = $('.item-page');
  const detailToolbar = $('.item-toolbar');
  const detailRow = main?.querySelector('.row.g-4');

  let items = [];
  let categories = [];
  let collections = [];
  let currentItem = null;
  let editing = false;
  let currentListPage = 1;
  let currentListTerm = '';
  let listTotalPages = 1;
  let listSearchTimer = null;

  const listSection = document.createElement('section');
  listSection.id = 'itemListSection';
  listSection.className = 'section-block';
  listSection.innerHTML = `<div class="section-heading d-flex flex-wrap justify-content-between align-items-end gap-3"><div><span class="section-eyebrow">Inventário institucional</span><h1 class="page-title">Itens catalogados</h1><p class="page-lead">Consulte os registros mais recentes do acervo.</p></div><a class="btn btn-primary" href="cadastro-peca.html"><i class="bi bi-plus-lg me-2"></i>Cadastrar peça</a></div><div class="input-group mb-4"><span class="input-group-text"><i class="bi bi-search"></i></span><input id="itemListSearch" class="form-control" type="search" placeholder="Pesquisar por título, descrição ou categoria..."></div><div id="itemListGrid" class="row g-3 g-xl-4"></div><p id="itemListEmpty" class="text-secondary d-none">Nenhum item encontrado.</p><nav id="itemListPagination" class="d-flex flex-wrap align-items-center justify-content-center gap-2 mt-4" aria-label="Paginação dos itens"></nav>`;
  if (main) main.prepend(listSection);

  function notify(message, type = 'success') { API.showMessage(null, message, type); }

  function itemCard(item) {
    return `<div class="col-12 col-md-6 col-xl-4"><a class="archive-card d-block h-100 text-decoration-none" href="item.html?id_item=${encodeURIComponent(item.id_item)}"><img class="card-img-top" src="${esc(API.itemImage(item))}" alt="${esc(item.titulo)}" loading="lazy" onerror="this.src='/assets/img/sem-imagem.svg'"><div class="card-body"><span class="muted-label">${esc(item.Categoria || 'Sem categoria')} · ${esc(item.especializacao?.tipo || 'Item geral')}</span><h3 class="card-title">${esc(item.titulo)}</h3><p class="card-text">${esc(item.descricao || 'Sem descrição cadastrada.')}</p><small class="text-secondary">${esc(item.status || '')}</small></div></a></div>`;
  }

  function renderList(result) {
    const grid = $('#itemListGrid');
    if (grid) grid.innerHTML = items.map(itemCard).join('');
    $('#itemListEmpty')?.classList.toggle('d-none', items.length > 0);

    const pagination = $('#itemListPagination');
    listTotalPages = Number(result?.total_paginas || 1);
    currentListPage = Number(result?.pagina || 1);
    if (pagination) {
      pagination.innerHTML = listTotalPages <= 1 ? '' : `
        <button class="btn btn-outline-primary btn-sm" data-item-page="${currentListPage - 1}" ${currentListPage <= 1 ? 'disabled' : ''}>Anterior</button>
        <span class="small text-secondary">Página ${currentListPage} de ${listTotalPages} · ${result.total} item(ns)</span>
        <button class="btn btn-outline-primary btn-sm" data-item-page="${currentListPage + 1}" ${currentListPage >= listTotalPages ? 'disabled' : ''}>Próxima</button>`;
    }
  }

  async function loadItemList(page = 1, term = '') {
    currentListTerm = term;
    const params = new URLSearchParams({ pagina: String(page), limite: '12', termo: term });
    const result = await API.request(`/museu/acervo/pagina?${params.toString()}`);
    items = result.dados || [];
    renderList(result);
  }

  function showList() {
    history.pushState({}, '', 'item.html');
    if (detailRow) detailRow.classList.add('d-none');
    if (detailToolbar) detailToolbar.classList.add('d-none');
    listSection.classList.remove('d-none');
    editing = false;
  }

  function showDetailToolbar() {
    if (detailToolbar) detailToolbar.classList.remove('d-none');
    listSection.classList.add('d-none');
    detailRow?.classList.remove('d-none');
    if (detailToolbar && !$('#backToItemList')) {
      const actions = detailToolbar.querySelector('.d-flex.gap-2');
      const back = document.createElement('button');
      back.id = 'backToItemList'; back.type = 'button'; back.className = 'btn btn-light btn-sm';
      back.innerHTML = '<i class="bi bi-arrow-left me-1"></i>Todos os itens';
      actions?.prepend(back);
      back.addEventListener('click', showList);
    }
  }

  function renderDetail(item) {
    currentItem = item;
    showDetailToolbar();
    history.replaceState({}, '', `item.html?id_item=${item.id_item}`);
    const detail = $('.item-details-card');
    const gallery = $('.item-gallery-card');
    const media = item.midias || [];
    const imageUrl = API.itemImage(item);
    if (gallery) gallery.innerHTML = `<div class="main-photo-wrap"><span class="photo-stamp">Registro do acervo</span><img id="main-gallery-img" class="main-gallery-img" src="${esc(imageUrl)}" alt="${esc(item.titulo)}" onerror="this.src='/assets/img/sem-imagem.svg'"></div><div class="gallery-caption">${media.length} mídia(s) cadastrada(s)</div>${media.length > 1 ? `<div class="row g-2 gallery-thumbnails">${media.map(entry => `<div class="col-3"><button class="gallery-thumb" type="button" data-gallery-image="${esc(entry.arquivo_url)}"><img src="${esc(entry.arquivo_url)}" alt="${esc(entry.descricao || item.titulo)}"></button></div>`).join('')}</div>` : ''}`;
    const collectionsText = (item.colecoes || []).map(c => `<a href="colecoes.html?id_colecao=${c.id_colecao}">${esc(c.titulo)}</a>`).join(', ') || 'Sem coleção vinculada';
    const specialty = item.especializacao ? Object.entries(item.especializacao.dados || {}).map(([key, value]) => `<div class="col-12 col-md-6"><div class="detail-data-box"><span class="muted-label">${esc(key.replaceAll('_', ' '))}</span><p class="mb-0">${esc(value ?? 'Não informado')}</p></div></div>`).join('') : '<p class="text-secondary">Este item não possui especialização.</p>';
    if (detail) detail.innerHTML = `<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3"><span class="badge rounded-pill badge-soft-gold">${esc(item.Categoria || 'Sem categoria')}</span><span class="badge rounded-pill badge-soft-blue">${esc(item.status || '')}</span></div><h1 class="page-title">${esc(item.titulo)}</h1><p class="page-lead">${esc(item.descricao || 'Sem descrição cadastrada.')}</p><div class="detail-data-grid row g-3"><div class="col-12 col-md-6"><div class="detail-data-box"><span class="muted-label">Origem</span><p>${esc(item.origem || 'Não informada')}</p></div></div><div class="col-12 col-md-6"><div class="detail-data-box"><span class="muted-label">Data de aquisição</span><p>${esc(API.formatDate(item.data_aquisicao))}</p></div></div><div class="col-12 col-md-6"><div class="detail-data-box"><span class="muted-label">Estado de conservação</span><p>${esc(item.estado_conservacao || 'Não informado')}</p></div></div><div class="col-12 col-md-6"><div class="detail-data-box"><span class="muted-label">Cadastrado em</span><p>${esc(API.formatDate(item.data_cadastro))}</p></div></div><div class="col-12"><div class="detail-data-box"><span class="muted-label">Coleções vinculadas</span><p>${collectionsText}</p></div></div><div class="col-12"><h2 class="h5 mt-2">Especialização: ${esc(item.especializacao?.tipo || 'Não possui')}</h2><div class="row g-3">${specialty}</div></div></div><div class="d-flex flex-wrap gap-2 mt-4"><button class="btn btn-primary" id="openItemEdit"><i class="bi bi-pencil-square me-2"></i>Editar item</button><button class="btn btn-outline-danger" id="openItemDelete"><i class="bi bi-trash me-2"></i>Excluir item</button></div><div id="itemEditPanel" class="panel-card mt-4 d-none"><h2 class="h5">Editar informações</h2><form id="itemEditForm"></form></div>`;
    const breadcrumb = detailToolbar?.querySelector('.breadcrumb');
    if (breadcrumb) breadcrumb.innerHTML = `<li class="breadcrumb-item"><a href="index.html">Início</a></li><li class="breadcrumb-item"><a href="item.html">Itens catalogados</a></li><li class="breadcrumb-item active" aria-current="page">${esc(item.titulo)}</li>`;
    $('#openItemEdit')?.addEventListener('click', openEdit);
    $('#openItemDelete')?.addEventListener('click', deleteItem);
  }

  async function openEdit() {
    if (!currentItem) return;
    const panel = $('#itemEditPanel');
    const form = $('#itemEditForm');
    const type = currentItem.especializacao?.tipo || '';
    const selected = (currentItem.colecoes || []).map(c => String(c.id_colecao));
    form.innerHTML = `<div class="row g-3"><div class="col-12"><label class="form-label" for="editItemTitle">Título *</label><input id="editItemTitle" class="form-control" maxlength="200" required value="${esc(currentItem.titulo)}"></div><div class="col-12"><label class="form-label" for="editItemDescription">Descrição</label><textarea id="editItemDescription" class="form-control" rows="3">${esc(currentItem.descricao)}</textarea></div><div class="col-md-6"><label class="form-label" for="editItemCategory">Categoria *</label><select id="editItemCategory" class="form-select" required>${categories.map(c => `<option value="${c.id_categoria}" ${Number(c.id_categoria) === Number(currentItem.id_categoria) ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div><div class="col-md-6"><label class="form-label" for="editItemStatus">Status *</label><select id="editItemStatus" class="form-select"><option value="Disponível" ${currentItem.status === 'Disponível' ? 'selected' : ''}>Disponível</option><option value="Indisponível" ${currentItem.status === 'Indisponível' ? 'selected' : ''}>Indisponível</option></select></div><div class="col-md-6"><label class="form-label" for="editItemOrigin">Origem</label><input id="editItemOrigin" class="form-control" value="${esc(currentItem.origem)}"></div><div class="col-md-6"><label class="form-label" for="editItemDate">Data de aquisição</label><input id="editItemDate" type="date" class="form-control" value="${esc(String(currentItem.data_aquisicao || '').slice(0, 10))}"></div><div class="col-md-6"><label class="form-label" for="editItemCondition">Estado de conservação</label><input id="editItemCondition" class="form-control" value="${esc(currentItem.estado_conservacao)}"></div><div class="col-12"><label class="form-label" for="editItemMediaUrl">URL da imagem principal</label><input id="editItemMediaUrl" type="url" maxlength="500" class="form-control" value="${esc(currentItem.midias?.[0]?.arquivo_url || '')}" placeholder="https://..."><small class="form-text">Informe uma URL pública. O arquivo local selecionado no computador não é enviado ao servidor.</small></div><div class="col-12"><label class="form-label" for="editItemCollections">Coleções vinculadas</label><select id="editItemCollections" class="form-select" multiple size="${Math.min(6, Math.max(2, collections.length))}">${collections.map(c => `<option value="${c.id_colecao}" ${selected.includes(String(c.id_colecao)) ? 'selected' : ''}>${esc(c.titulo)}</option>`).join('')}</select><small class="form-text">Selecione uma ou mais coleções. Use Ctrl para múltipla seleção.</small></div></div>${type ? `<hr><h3 class="h6">Dados específicos de ${esc(type)}</h3>${Form.specializationFields(type, currentItem.especializacao.dados)}` : '<p class="text-secondary mt-3">Item sem especialização cadastrada.</p>'}<div class="d-flex gap-2 mt-4"><button class="btn btn-primary" type="submit">Salvar alterações</button><button class="btn btn-light" id="cancelItemEdit" type="button">Cancelar</button></div>`;
    panel.classList.remove('d-none');
    if (type === 'partitura') {
      try {
        await Form.fillMusicSelect(form, currentItem.especializacao.dados.id_musica);
      } catch (error) {
        notify(`Não foi possível carregar as músicas: ${error.message}`, 'warning');
      }
    }
    form.onsubmit = saveEdit;
    $('#cancelItemEdit')?.addEventListener('click', () => panel.classList.add('d-none'));
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveEdit(event) {
    event.preventDefault();
    const form = $('#itemEditForm');
    if (form && !form.reportValidity()) return;
    const submitButton = form?.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Salvando...';
    }
    const type = currentItem.especializacao?.tipo || '';
    const acervo = {
      titulo: $('#editItemTitle').value.trim(),
      descricao: $('#editItemDescription').value.trim() || null,
      id_categoria: Number($('#editItemCategory').value),
      status: $('#editItemStatus').value,
      origem: $('#editItemOrigin').value.trim() || null,
      data_aquisicao: $('#editItemDate').value || null,
      estado_conservacao: $('#editItemCondition').value.trim() || null
    };
    const ids_colecao = [...$('#editItemCollections').selectedOptions].map(option => Number(option.value));
    const specialty = type ? Form.readSpecialization(type, $('#itemEditForm')) : {};
    try {
      // A rota genérica identifica a especialização pelo objeto enviado no JSON.
      const updatePath = `/museu/acervo/${currentItem.id_item}`;
      await API.request(updatePath, { method: 'PUT', body: JSON.stringify({ acervo, ...specialty, ids_colecao }) });
      const mediaUrl = $('#editItemMediaUrl').value.trim();
      let mediaWarning = '';
      if (mediaUrl) {
        const existingMedia = currentItem.midias?.[0];
        const mediaBody = {
          tipo_midia: existingMedia?.tipo_midia || 'Imagem',
          arquivo_url: mediaUrl,
          descricao: existingMedia?.descricao || `Imagem principal de ${acervo.titulo}`
        };
        try {
          await API.request(existingMedia ? `/museu/midia/${existingMedia.id_midia}` : `/museu/midia/${currentItem.id_item}`, {
            method: existingMedia ? 'PUT' : 'POST',
            body: JSON.stringify(mediaBody)
          });
        } catch (mediaError) {
          mediaWarning = ` Os dados do item foram atualizados, mas a imagem não foi salva: ${mediaError.message}`;
        }
      }
      notify(`Item atualizado com sucesso.${mediaWarning}`, mediaWarning ? 'warning' : 'success');
      const refreshed = await API.request(`/museu/acervo/${currentItem.id_item}`);
      currentItem = refreshed;
      renderDetail(refreshed);
    } catch (error) {
      notify(error.message, 'danger');
    } finally {
      const button = $('#itemEditForm button[type="submit"]');
      if (button) {
        button.disabled = false;
        button.textContent = 'Salvar alterações';
      }
    }
  }

  async function deleteItem() {
    if (!currentItem || !confirm(`Deseja excluir definitivamente "${currentItem.titulo}"?`)) return;
    const itemId = currentItem.id_item;
    try {
      await API.request(`/museu/acervo/${itemId}`, { method: 'DELETE' });
      notify('Item excluído com sucesso.');
      await loadItemList(currentListPage, currentListTerm);
      showList();
    } catch (error) {
      notify(error.message, 'danger');
    }
  }

  try {
    const [categoryResponse, collectionResponse] = await Promise.all([
      API.request('/museu/categoria'), API.request('/museu/colecao')
    ]);
    categories = categoryResponse.dados || [];
    collections = collectionResponse.dados || [];
    await loadItemList(1, '');
    $('#itemListSearch')?.addEventListener('input', event => {
      clearTimeout(listSearchTimer);
      const term = event.target.value.trim();
      listSearchTimer = setTimeout(() => {
        loadItemList(1, term).catch(error => notify(error.message, 'danger'));
      }, 280);
    });
    $('#itemListPagination')?.addEventListener('click', event => {
      const button = event.target.closest('[data-item-page]');
      if (!button) return;
      const page = Number(button.dataset.itemPage);
      if (page > 0) loadItemList(page, currentListTerm).catch(error => notify(error.message, 'danger'));
    });
    $('#toggleEditMode')?.addEventListener('click', openEdit);
    const toolbarDelete = detailToolbar?.querySelector('[data-bs-target="#deleteRecordModal"]');
    if (toolbarDelete) {
      toolbarDelete.removeAttribute('data-bs-target');
      toolbarDelete.removeAttribute('data-bs-toggle');
      toolbarDelete.addEventListener('click', deleteItem);
    }
    const requestedId = new URLSearchParams(location.search).get('id_item');
    if (requestedId) {
      const item = await API.request(`/museu/acervo/${encodeURIComponent(requestedId)}`);
      renderDetail(item);
    } else {
      showList();
    }
    $('#itemListGrid')?.addEventListener('click', event => {
      const card = event.target.closest('a[href*="id_item="]');
      if (card) return;
    });
    document.querySelector('.item-gallery-card')?.addEventListener('click', event => {
      const thumb = event.target.closest('[data-gallery-image]');
      if (thumb) $('#main-gallery-img').src = thumb.dataset.galleryImage;
    });
    window.addEventListener('popstate', () => location.reload());
  } catch (error) { API.showMessage(null, error.message); }
});
