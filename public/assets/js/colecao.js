// Busca, edição e remoção demonstrativa dos registros da coleção.
document.addEventListener('DOMContentLoaded', () => {
  const search = document.getElementById('collectionSearchInput');
  const cards = Array.from(document.querySelectorAll('.catalog-card-wrap'));
  const empty = document.getElementById('collectionEmpty');
  const toast = bootstrap.Toast.getOrCreateInstance(document.getElementById('collectionToast'));
  const toastMessage = document.getElementById('collectionToastMessage');
  const editItemModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('editItemModal'));
  const deleteItemModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteItemModal'));
  let selectedCard = null;

  function notify(message) {
    toastMessage.textContent = message;
    toast.show();
  }

  function filterCards() {
    const term = search.value.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;
    cards.forEach((card) => {
      const matches = card.dataset.title.includes(term) || card.textContent.toLocaleLowerCase('pt-BR').includes(term);
      card.classList.toggle('d-none', !matches);
      if (matches) visible += 1;
    });
    empty.classList.toggle('d-none', visible > 0);
  }

  search.addEventListener('input', filterCards);
  document.getElementById('clearCollectionSearch').addEventListener('click', () => {
    search.value = '';
    filterCards();
    search.focus();
  });

  document.querySelectorAll('.edit-item-btn').forEach((button) => {
    button.addEventListener('click', () => {
      selectedCard = button.closest('.catalog-card-wrap');
      document.getElementById('editItemTitle').value = button.dataset.title;
      document.getElementById('editItemDescription').value = button.dataset.description;
      editItemModal.show();
    });
  });

  document.getElementById('editItemForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!selectedCard) return;
    const title = document.getElementById('editItemTitle').value.trim();
    const description = document.getElementById('editItemDescription').value.trim();
    selectedCard.querySelector('.card-title').textContent = title;
    selectedCard.querySelector('.card-text').textContent = description;
    selectedCard.dataset.title = title.toLocaleLowerCase('pt-BR');
    const editButton = selectedCard.querySelector('.edit-item-btn');
    editButton.dataset.title = title;
    editButton.dataset.description = description;
    editItemModal.hide();
    notify('Peça atualizada nesta demonstração.');
  });

  document.querySelectorAll('.delete-item-btn').forEach((button) => {
    button.addEventListener('click', () => {
      selectedCard = button.closest('.catalog-card-wrap');
      document.getElementById('deleteItemName').textContent = button.dataset.title;
      deleteItemModal.show();
    });
  });

  document.getElementById('confirmDeleteItem').addEventListener('click', () => {
    if (selectedCard) selectedCard.remove();
    selectedCard = null;
    deleteItemModal.hide();
    notify('Peça removida da lista exibida.');
    filterCards();
  });

  document.getElementById('editCollectionForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const newName = document.getElementById('collectionName').value.trim();
    const heroTitle = document.querySelector('.collection-hero .page-title');
    heroTitle.textContent = newName;
    document.querySelector('.breadcrumb-item.active').textContent = 'Dossiê da Coleção';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('editCollectionModal')).hide();
    notify('Dados da coleção atualizados nesta demonstração.');
  });
});
