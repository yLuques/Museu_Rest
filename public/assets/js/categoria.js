// Filtros por núcleo curatorial, ordenação e ações nos cartões.
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('categoryGrid');
  const cards = () => Array.from(grid.querySelectorAll('.category-card-wrap'));
  const empty = document.getElementById('categoryEmpty');
  const count = document.getElementById('categoryCount');
  const pieceModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('pieceModal'));
  const editModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryEditModal'));
  const deleteModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryDeleteModal'));
  let currentCard = null;
  let activeRegion = 'all';

  function refreshCards() {
    let visible = 0;
    cards().forEach((card) => {
      const matches = activeRegion === 'all' || card.dataset.region === activeRegion;
      card.classList.toggle('d-none', !matches);
      if (matches) visible += 1;
    });
    empty.classList.toggle('d-none', visible > 0);
    count.textContent = `Exibindo ${visible} ${visible === 1 ? 'obra selecionada' : 'obras selecionadas'}`;
  }

  document.querySelectorAll('[data-region-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      activeRegion = button.dataset.regionFilter;
      document.querySelectorAll('[data-region-filter]').forEach((tab) => tab.classList.toggle('active', tab === button));
      refreshCards();
    });
  });

  document.getElementById('sortCategory').addEventListener('change', (event) => {
    const direction = event.target.value === 'za' ? -1 : 1;
    cards().sort((a, b) => a.dataset.title.localeCompare(b.dataset.title, 'pt-BR') * direction)
      .forEach((card) => grid.appendChild(card));
  });

  grid.addEventListener('click', (event) => {
    const examine = event.target.closest('.examine-btn');
    const edit = event.target.closest('.category-edit-btn');
    const remove = event.target.closest('.category-delete-btn');

    if (examine) {
      currentCard = examine.closest('.category-card-wrap');
      document.getElementById('pieceModalTitle').textContent = currentCard.querySelector('.card-title').textContent;
      document.getElementById('pieceModalDescription').textContent = currentCard.querySelector('.card-text').textContent;
      pieceModal.show();
    }

    if (edit) {
      currentCard = edit.closest('.category-card-wrap');
      document.getElementById('categoryEditName').value = edit.dataset.title;
      document.getElementById('categoryEditDescription').value = edit.dataset.description;
      editModal.show();
    }

    if (remove) {
      currentCard = remove.closest('.category-card-wrap');
      document.getElementById('categoryDeleteName').textContent = remove.dataset.title;
      deleteModal.show();
    }
  });

  document.getElementById('saveCategoryEdit').addEventListener('click', () => {
    if (!currentCard) return;
    const title = document.getElementById('categoryEditName').value.trim();
    const description = document.getElementById('categoryEditDescription').value.trim();
    currentCard.querySelector('.card-title').textContent = title;
    currentCard.querySelector('.card-text').textContent = description;
    currentCard.dataset.title = title.toLocaleLowerCase('pt-BR');
    const editButton = currentCard.querySelector('.category-edit-btn');
    editButton.dataset.title = title;
    editButton.dataset.description = description;
    editModal.hide();
  });

  document.getElementById('confirmCategoryDelete').addEventListener('click', () => {
    if (currentCard) currentCard.remove();
    currentCard = null;
    deleteModal.hide();
    refreshCards();
  });
});
