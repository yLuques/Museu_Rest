(() => {
  const esc = value => window.MuseuAPI.escapeHTML(value ?? '');

  function specializationFields(tipo, dados = {}) {
    if (tipo === 'documento') return `
      <div class="row g-3"><div class="col-md-6"><label class="form-label" for="special-tipo-documento">Tipo de documento *</label><input id="special-tipo-documento" class="form-control" maxlength="50" required value="${esc(dados.tipo_documento)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-autor">Autor</label><input id="special-autor" class="form-control" maxlength="150" value="${esc(dados.autor)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-data-documento">Data do documento</label><input id="special-data-documento" type="date" class="form-control" value="${esc(String(dados.data_documento || '').slice(0,10))}"></div></div>`;
    if (tipo === 'instrumento') return `
      <div class="row g-3"><div class="col-md-6"><label class="form-label" for="special-tipo-instrumento">Tipo de instrumento *</label><input id="special-tipo-instrumento" class="form-control" maxlength="100" required value="${esc(dados.tipo_instrumento)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-fabricante">Fabricante</label><input id="special-fabricante" class="form-control" maxlength="150" value="${esc(dados.fabricante)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-ano-fabricacao">Ano de fabricação</label><input id="special-ano-fabricacao" type="number" min="0" max="32767" class="form-control" value="${esc(dados.ano_fabricacao)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-antigo-dono">Antigo dono</label><input id="special-antigo-dono" class="form-control" maxlength="150" value="${esc(dados.antigo_dono)}"></div></div>`;
    if (tipo === 'partitura') return `
      <div class="row g-3"><div class="col-md-6"><label class="form-label" for="special-id-musica">ID da música *</label><input id="special-id-musica" type="number" min="1" class="form-control" required value="${esc(dados.id_musica)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-partitura-autor">Autor</label><input id="special-partitura-autor" class="form-control" maxlength="150" value="${esc(dados.autor)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-ano-criacao">Ano de criação</label><input id="special-ano-criacao" type="number" min="0" class="form-control" value="${esc(dados.ano_criacao)}"></div>
      <div class="col-md-6"><label class="form-label" for="special-arquivo-url">URL do arquivo</label><input id="special-arquivo-url" type="url" class="form-control" maxlength="500" value="${esc(dados.arquivo_url)}"></div></div>`;
    return '<p class="text-secondary small">Este item não possui especialização.</p>';
  }

  function readSpecialization(tipo, root = document) {
    const value = id => root.querySelector(`#${id}`)?.value ?? '';
    if (tipo === 'documento') return {
      documento: {
        tipo_documento: value('special-tipo-documento').trim(),
        autor: value('special-autor').trim() || null,
        data_documento: value('special-data-documento') || null
      }
    };
    if (tipo === 'instrumento') return {
      instrumento: {
        tipo_instrumento: value('special-tipo-instrumento').trim(),
        fabricante: value('special-fabricante').trim() || null,
        ano_fabricacao: value('special-ano-fabricacao') ? Number(value('special-ano-fabricacao')) : null,
        antigo_dono: value('special-antigo-dono').trim() || null
      }
    };
    if (tipo === 'partitura') return {
      partitura: {
        id_musica: Number(value('special-id-musica')),
        autor: value('special-partitura-autor').trim() || null,
        ano_criacao: value('special-ano-criacao') ? Number(value('special-ano-criacao')) : null,
        arquivo_url: value('special-arquivo-url').trim() || null
      }
    };
    return {};
  }

  function fillSelect(select, options, placeholder, valueKey, labelKey, selected = []) {
    if (!select) return;
    const selectedSet = new Set(selected.map(String));
    select.innerHTML = `<option value="">${esc(placeholder)}</option>` + options.map(option => {
      const value = String(option[valueKey]);
      return `<option value="${esc(value)}" ${selectedSet.has(value) ? 'selected' : ''}>${esc(option[labelKey])}</option>`;
    }).join('');
  }

  async function fillMusicSelect(root = document, selectedId = '') {
    const input = root.querySelector('#special-id-musica');
    if (!input) return;
    const response = await window.MuseuAPI.request('/museu/musica');
    const songs = response.dados || [];
    const select = document.createElement('select');
    select.id = 'special-id-musica';
    select.className = 'form-select';
    select.required = true;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecione uma música';
    select.append(placeholder);
    for (const song of songs) {
      const option = document.createElement('option');
      option.value = String(song.id_musica);
      option.textContent = `${song.titulo}${song.compositor ? ` — ${song.compositor}` : ''}`;
      option.selected = String(song.id_musica) === String(selectedId);
      select.append(option);
    }
    input.replaceWith(select);
  }

  window.MuseuItemForm = {
    specializationFields,
    readSpecialization,
    fillSelect,
    fillMusicSelect
  };
})();
