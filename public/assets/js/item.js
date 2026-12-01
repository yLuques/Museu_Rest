// Galeria e modo de edição do registro catalográfico.
document.addEventListener('DOMContentLoaded', () => {
  const mainImage = document.getElementById('main-gallery-img');
  document.querySelectorAll('.gallery-thumb').forEach((button) => {
    button.addEventListener('click', () => {
      mainImage.src = button.dataset.image;
      document.querySelectorAll('.gallery-thumb').forEach((thumb) => thumb.classList.toggle('active', thumb === button));
    });
  });

  const editButton = document.getElementById('toggleEditMode');
  const editNote = document.getElementById('editModeNote');
  const editActions = document.getElementById('editActions');
  const editableFields = Array.from(document.querySelectorAll('.detail-control'));
  const initialValues = editableFields.map((field) => field.value);
  let editing = false;
  const toast = bootstrap.Toast.getOrCreateInstance(document.getElementById('itemToast'));

  function notify(message) {
    document.getElementById('itemToastMessage').textContent = message;
    toast.show();
  }

  function setEditing(value) {
    editing = value;
    editableFields.forEach((field) => {
      if (field.tagName === 'SELECT') field.disabled = !value;
      else field.readOnly = !value;
    });
    editNote.classList.toggle('d-none', !value);
    editActions.classList.toggle('d-none', !value);
    editButton.classList.toggle('d-none', value);
  }

  editButton.addEventListener('click', () => setEditing(true));
  document.getElementById('cancelEdit').addEventListener('click', () => {
    editableFields.forEach((field, index) => { field.value = initialValues[index]; });
    setEditing(false);
  });
  document.getElementById('saveEdit').addEventListener('click', () => {
    initialValues.splice(0, initialValues.length, ...editableFields.map((field) => field.value));
    setEditing(false);
    notify('Alterações salvas nesta demonstração.');
  });

  document.getElementById('confirmRecordDelete').addEventListener('click', () => {
    bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteRecordModal')).hide();
    notify('A exclusão foi simulada. Conecte a tela ao backend para remover o registro de forma permanente.');
  });
});
