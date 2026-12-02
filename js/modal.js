let modalProductId = null;
let modalOpener = null;

function openProductModal(product, opener) {
    const modal = document.querySelector('[data-modal]');
    const image = modal.querySelector('[data-quick-image]');
    const add = modal.querySelector('[data-modal-add]');
    const stock = modal.querySelector('[data-modal-stock]');

    image.src = `images/${product.image}.jpg`;
    image.alt = product.title;
    modal.querySelector('[data-modal-category]').textContent = categoryTitle(product.category);
    modal.querySelector('[data-quick-title]').textContent = product.title;
    modal.querySelector('[data-quick-description]').textContent = product.description;
    modal.querySelector('[data-quick-price]').textContent = formatPrice(product.price);
    modal.querySelector('[data-modal-link]').href = `product.html?id=${product.id}`;
    stock.textContent = product.isAvailable ? 'В наличии' : 'Под заказ, 5–7 дней';
    stock.classList.toggle('stock-no', !product.isAvailable);
    add.disabled = !product.isAvailable;
    add.textContent = product.isAvailable ? 'В корзину' : 'Нет в наличии';

    modalProductId = product.id;
    modalOpener = opener;
    modal.showModal();
}

function initModal() {
    const modal = document.querySelector('[data-modal]');
    if (!modal) {
        return;
    }
    modal.querySelector('[data-close]').addEventListener('click', () => modal.close());
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.close();
        }
    });
    modal.addEventListener('close', () => modalOpener?.focus());
    modal.querySelector('[data-modal-add]').addEventListener('click', () => {
        addToCart(modalProductId);
        modal.close();
    });
}
