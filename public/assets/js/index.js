// Busca e filtros da página inicial.
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('quickSearch');
  const searchForm = document.getElementById('searchForm');
  const searchButton = document.getElementById('searchButton');
  const clearButton = document.getElementById('clearSearch');
  const resultCards = Array.from(document.querySelectorAll('.searchable-card'));
  const resultsCaption = document.getElementById('resultsCaption');
  const emptyMessage = document.getElementById('searchEmpty');
  const resultsPanel = document.getElementById('instantResults');

  function runSearch() {
    const term = searchInput.value.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;

    resultCards.forEach((card) => {
      const matches = !term || card.textContent.toLocaleLowerCase('pt-BR').includes(term);
      card.classList.toggle('d-none', !matches);
      if (matches) visible += 1;
    });

    resultsCaption.textContent = term ? `Registros para “${searchInput.value.trim()}”` : 'Exibindo todos os resultados recentes';
    emptyMessage.classList.toggle('d-none', visible > 0);
  }

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runSearch();
    resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  searchButton.addEventListener('click', runSearch);
  searchInput.addEventListener('input', runSearch);
  clearButton.addEventListener('click', () => {
    searchInput.value = '';
    runSearch();
    searchInput.focus();
  });

  document.getElementById('hideResults').addEventListener('click', () => {
    resultsPanel.classList.add('d-none');
  });

  document.querySelectorAll('.remove-chip').forEach((button) => {
    button.addEventListener('click', () => button.closest('.filter-chip').remove());
  });

  document.getElementById('filtersForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const selected = Array.from(event.currentTarget.querySelectorAll('input:checked'));
    const counter = document.querySelector('.filter-count');
    counter.textContent = selected.length;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('filtersModal')).hide();
  });

});
