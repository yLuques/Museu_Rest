// Pré-visualização da imagem, criação de opções e validação do formulário.
document.addEventListener('DOMContentLoaded', () => {
  const imageInput = document.getElementById('pieceImage');
  const imagePreview = document.getElementById('piecePreview');
  const taxonomyModalElement = document.getElementById('newTaxonomyModal');
  const taxonomyModal = bootstrap.Modal.getOrCreateInstance(taxonomyModalElement);
  let taxonomyKind = 'categoria';

  imageInput.addEventListener('change', () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/tiff'];
    if (!allowed.includes(file.type)) {
      alert('Selecione uma imagem JPG, PNG ou TIFF.');
      imageInput.value = '';
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 20 MB.');
      imageInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => { imagePreview.src = event.target.result; };
    reader.readAsDataURL(file);
  });

  document.querySelectorAll('[data-kind]').forEach((button) => {
    button.addEventListener('click', () => {
      taxonomyKind = button.dataset.kind;
      const isCategory = taxonomyKind === 'categoria';
      document.getElementById('newTaxonomyTitle').textContent = isCategory ? 'Criar Nova Categoria' : 'Criar Nova Coleção';
      document.getElementById('newTaxonomyDescription').textContent = isCategory ? 'Cadastre um novo grupo para catalogação.' : 'Cadastre uma nova coleção de custódia institucional.';
      document.getElementById('modal-input-nome').placeholder = isCategory ? 'Ex: Têxteis Litúrgicos e Paramentos' : 'Ex: Coleção de Arte Sacra';
    });
  });

  document.getElementById('newTaxonomyForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const nameInput = document.getElementById('modal-input-nome');
    const name = nameInput.value.trim();
    if (!name) return;
    const select = document.getElementById(taxonomyKind === 'categoria' ? 'select-categoria' : 'select-colecao');
    const option = new Option(name, name, true, true);
    select.add(option);
    taxonomyModal.hide();
    event.currentTarget.reset();
  });

  document.getElementById('registerForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      form.querySelector(':invalid')?.focus();
      return;
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById('registerSuccessModal')).show();
  });
});
