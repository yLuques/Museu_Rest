document.addEventListener('DOMContentLoaded', async () => {
  const API = window.MuseuAPI;
  const FormHelper = window.MuseuItemForm;
  try { await API.requireAuth(); } catch (_) { return; }

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = API.escapeHTML;
  const form = $('#registerForm');
  if (!form) return;

  let categories = [];
  let collections = [];
  let taxonomyKind = 'categoria';

  function notify(message, type = 'success') { API.showMessage(null, message, type); }

  function ensureElement(id, html, after) {
    if ($('#' + id)) return $('#' + id);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    const element = wrapper.firstElementChild;
    after?.after(element);
    return element;
  }

  const taxonomyPanel = $('.taxonomy-panel') || $('#select-categoria')?.closest('.panel-card');
  const categorySelect = $('#select-categoria');
  const collectionSelect = $('#select-colecao');
  const titleInput = $('#titulo-peca');
  const statusAnchor = $('.general-data-panel .row.g-3');

  function refreshSelects() {
    FormHelper.fillSelect(categorySelect, categories, 'Selecione uma categoria', 'id_categoria', 'nome');
    FormHelper.fillSelect(collectionSelect, collections, 'Selecione uma coleção', 'id_colecao', 'titulo');
  }

  // Remover dados fictícios e localização, que não existe no modelo do banco.
  $('.location-form-panel')?.remove();
  if (titleInput) titleInput.value = '';
  $('#descricao-peca') && ($('#descricao-peca').value = '');
  $('#origem-peca') && ($('#origem-peca').value = '');
  $('#data-aquisicao') && ($('#data-aquisicao').value = '');
  if (categorySelect) categorySelect.innerHTML = '<option value="">Carregando categorias...</option>';
  if (collectionSelect) collectionSelect.innerHTML = '<option value="">Carregando coleções...</option>';

  const generalPanel = $('.general-data-panel');
  const firstTitle = titleInput?.closest('.mb-3');
  const typeWrapper = document.createElement('div');
  typeWrapper.className = 'mb-3';
  typeWrapper.innerHTML = `<label class="form-label" for="item-specialization-type">Tipo de item *</label><select id="item-specialization-type" class="form-select" required><option value="">Selecione o tipo</option><option value="documento">Documento</option><option value="instrumento">Instrumento</option><option value="partitura">Partitura</option></select><div class="form-text">O tipo escolhido determina quais dados específicos serão solicitados.</div>`;
  firstTitle?.after(typeWrapper);

  const specialtyPanel = document.createElement('section');
  specialtyPanel.className = 'panel-card mt-4';
  specialtyPanel.id = 'specializationPanel';
  specialtyPanel.innerHTML = `<div class="panel-title-row"><h2>Dados da especialização</h2></div><div id="specializationFields"><p class="text-secondary mb-0">Selecione Documento, Instrumento ou Partitura para exibir os campos correspondentes.</p></div>`;
  generalPanel?.after(specialtyPanel);

  const statusWrapper = document.createElement('div');
  statusWrapper.className = 'col-12 col-md-4';
  statusWrapper.innerHTML = `<label class="form-label" for="item-status">Status *</label><select class="form-select" id="item-status" required><option value="Disponível">Disponível</option><option value="Indisponível">Indisponível</option></select>`;
  statusAnchor?.append(statusWrapper);

  const mediaPanel = $('.media-panel');
  const mediaUrlWrapper = document.createElement('div');
  mediaUrlWrapper.className = 'mt-3';
  mediaUrlWrapper.innerHTML = `<label class="form-label" for="pieceImageUrl">URL da imagem (opcional)</label><input class="form-control" id="pieceImageUrl" type="url" maxlength="500" placeholder="https://..."><div class="form-text">A imagem será vinculada ao item como mídia. O arquivo precisa estar hospedado em uma URL acessível.</div>`;
  mediaPanel?.append(mediaUrlWrapper);

  $('#item-specialization-type')?.addEventListener('change', async event => {
    const type = event.target.value;
    $('#specializationFields').innerHTML = type
      ? FormHelper.specializationFields(type)
      : '<p class="text-secondary mb-0">Selecione um tipo de item.</p>';
    if (type === 'partitura') {
      try {
        const musicResponse = await API.request('/museu/musica');
        const musicas = musicResponse.dados || [];
        const input = $('#special-id-musica');
        if (input) {
          const select = document.createElement('select');
          select.id = 'special-id-musica'; select.className = 'form-select'; select.required = true;
          select.innerHTML = '<option value="">Selecione uma música</option>' + musicas.map(m => `<option value="${m.id_musica}">${esc(m.titulo)}${m.compositor ? ` — ${esc(m.compositor)}` : ''}</option>`).join('');
          input.replaceWith(select);
          const musicActions = document.createElement('div');
          musicActions.className = 'mt-2';
          musicActions.innerHTML = '<button type="button" class="btn btn-link btn-sm p-0" id="newMusicButton"><i class="bi bi-plus-circle me-1"></i>Cadastrar música</button>';
          select.parentElement?.append(musicActions);
          $('#newMusicButton')?.addEventListener('click', openMusicModal);
        }
      } catch (error) { notify(error.message, 'danger'); }
    }
  });

  async function openMusicModal() {
    let modal = $('#newMusicModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal fade'; modal.id = 'newMusicModal'; modal.tabIndex = -1;
      modal.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h2 class="modal-title h5">Cadastrar música</h2><button class="btn-close" type="button" data-bs-dismiss="modal"></button></div><form id="newMusicForm"><div class="modal-body"><div class="mb-3"><label class="form-label" for="newMusicTitle">Título *</label><input id="newMusicTitle" class="form-control" maxlength="150" required></div><div class="mb-3"><label class="form-label" for="newMusicComposer">Compositor</label><input id="newMusicComposer" class="form-control" maxlength="150"></div><div class="mb-3"><label class="form-label" for="newMusicYear">Ano de composição</label><input id="newMusicYear" class="form-control" type="number" min="0" max="9999"></div><div><label class="form-label" for="newMusicDescription">Descrição</label><textarea id="newMusicDescription" class="form-control" maxlength="300" rows="2"></textarea></div></div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar música</button></div></form></div></div>`;
      document.body.append(modal);
      $('#newMusicForm', modal).addEventListener('submit', async event => {
        event.preventDefault();
        const body = {
          titulo: $('#newMusicTitle', modal).value.trim(),
          compositor: $('#newMusicComposer', modal).value.trim() || null,
          ano_composicao: $('#newMusicYear', modal).value ? Number($('#newMusicYear', modal).value) : null,
          descricao: $('#newMusicDescription', modal).value.trim() || null
        };
        try {
          const created = await API.request('/museu/musica', { method: 'POST', body: JSON.stringify(body) });
          const select = $('#special-id-musica');
          const option = document.createElement('option');
          option.value = created.dados.id_musica;
          option.textContent = `${created.dados.titulo}${created.dados.compositor ? ` — ${created.dados.compositor}` : ''}`;
          select?.append(option);
          if (select) select.value = String(created.dados.id_musica);
          bootstrap.Modal.getOrCreateInstance(modal).hide();
          notify('Música cadastrada e selecionada.');
        } catch (error) { notify(error.message, 'danger'); }
      });
    }
    bootstrap.Modal.getOrCreateInstance(modal).show();
  }

  // Abrir modal correto para criar categoria ou coleção.
  document.querySelectorAll('[data-kind]').forEach(button => {
    button.addEventListener('click', () => {
      taxonomyKind = button.dataset.kind;
      $('#newTaxonomyTitle').textContent = taxonomyKind === 'categoria' ? 'Criar Nova Categoria' : 'Criar Nova Coleção';
      $('#newTaxonomyDescription').textContent = taxonomyKind === 'categoria' ? 'Cadastre uma classificação para os itens do acervo.' : 'Cadastre uma nova coleção para associar o item.';
      $('#modal-input-nome').value = '';
      $('#modal-input-desc').value = '';
      $('#modal-input-image').value = '';
      $('#taxonomyImagePreview').src = '/assets/img/sem-imagem.svg';
    });
  });

  $('#modal-input-image')?.addEventListener('input', () => {
    const preview = $('#taxonomyImagePreview');
    if (!preview) return;
    preview.src = $('#modal-input-image').value.trim() || '/assets/img/sem-imagem.svg';
    preview.onerror = () => { preview.onerror = null; preview.src = '/assets/img/sem-imagem.svg'; };
  });

  $('#newTaxonomyForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const nome = $('#modal-input-nome').value.trim();
    const descricao = $('#modal-input-desc').value.trim() || null;
    const imagem_url = $('#modal-input-image').value.trim() || null;
    try {
      if (taxonomyKind === 'categoria') {
        const result = await API.request('/museu/categoria', { method: 'POST', body: JSON.stringify({ nome, descricao, imagem_url }) });
        categories = (await API.request('/museu/categoria')).dados || [];
        refreshSelects();
        categorySelect.value = String(result.dados.id_categoria);
      } else {
        const result = await API.request('/museu/colecao', { method: 'POST', body: JSON.stringify({ titulo: nome, descricao, imagem_url }) });
        collections = (await API.request('/museu/colecao')).dados || [];
        refreshSelects();
        collectionSelect.value = String(result.dados.id_colecao);
      }
      bootstrap.Modal.getOrCreateInstance($('#newTaxonomyModal')).hide();
      notify(taxonomyKind === 'categoria' ? 'Categoria criada e selecionada.' : 'Coleção criada e selecionada.');
    } catch (error) { notify(error.message, 'danger'); }
  });

  // Preview da imagem local; persistência é feita pela URL acima.
  $('#pieceImage')?.addEventListener('change', event => {
    const file = event.target.files?.[0];
    const preview = $('#piecePreview');
    if (file && preview) preview.src = URL.createObjectURL(file);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const tipo = $('#item-specialization-type').value;
    const id_categoria = Number(categorySelect.value);
    const id_colecao = Number(collectionSelect.value);
    if (!tipo || !id_categoria || !id_colecao) {
      notify('Selecione o tipo do item, uma categoria e uma coleção.', 'warning');
      return;
    }

    const acervo = {
      id_categoria,
      titulo: $('#titulo-peca').value.trim(),
      descricao: $('#descricao-peca').value.trim() || null,
      origem: $('#origem-peca').value.trim() || null,
      data_aquisicao: $('#data-aquisicao').value || null,
      estado_conservacao: $('#estado-conservacao').value || null,
      status: $('#item-status').value
    };
    const specialty = FormHelper.readSpecialization(tipo, form);
    const button = form.querySelector('[type="submit"]') || document.querySelector('[form="registerForm"][type="submit"]');
    if (button) { button.disabled = true; button.dataset.original = button.innerHTML; button.textContent = 'Cadastrando...'; }
    try {
      const result = await API.request(`/museu/acervo/${tipo}/${id_colecao}`, {
        method: 'POST', body: JSON.stringify({ acervo, ...specialty })
      });
      const id_item = result.dados.id_item;
      const imageUrl = $('#pieceImageUrl').value.trim();
      let mediaWarning = '';
      if (imageUrl) {
        try {
          await API.request(`/museu/midia/${id_item}`, {
            method: 'POST', body: JSON.stringify({ tipo_midia: 'Imagem', arquivo_url: imageUrl, descricao: `Imagem principal de ${acervo.titulo}` })
          });
        } catch (mediaError) {
          mediaWarning = ` A peça foi cadastrada, mas a mídia não foi vinculada: ${mediaError.message}`;
        }
      }
      const successModal = $('#registerSuccessModal');
      if (successModal) {
        $('#registerSuccessTitle').textContent = 'Peça cadastrada';
        $('.modal-body p', successModal).textContent = `Item ${id_item} cadastrado e associado à coleção com sucesso.${mediaWarning}`;
        bootstrap.Modal.getOrCreateInstance(successModal).show();
      } else notify(`Item ${id_item} cadastrado com sucesso.${mediaWarning}`, mediaWarning ? 'warning' : 'success');
      form.reset();
      refreshSelects();
      $('#specializationFields').innerHTML = '<p class="text-secondary mb-0">Selecione um tipo de item.</p>';
      $('#piecePreview') && ($('#piecePreview').src = '/assets/img/sem-imagem.svg');
    } catch (error) { notify(error.message, 'danger'); }
    finally { if (button) { button.disabled = false; button.innerHTML = button.dataset.original || 'Cadastrar Peça'; } }
  });

  try {
    const [categoryResponse, collectionResponse] = await Promise.all([
      API.request('/museu/categoria'), API.request('/museu/colecao')
    ]);
    categories = categoryResponse.dados || [];
    collections = collectionResponse.dados || [];
    refreshSelects();
    if (!categories.length) notify('Cadastre uma categoria antes de cadastrar a peça.', 'warning');
    if (!collections.length) notify('Cadastre uma coleção antes de cadastrar a peça.', 'warning');
  } catch (error) { API.showMessage(null, error.message); }
});
