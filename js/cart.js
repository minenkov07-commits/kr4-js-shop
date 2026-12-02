const CART_KEY = 'sportbaza-cart';
const FREE_DELIVERY_FROM = 5000;
const DELIVERY_PRICE = 390;

function readCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(CART_KEY));
        return Array.isArray(saved) ? saved.filter((item) => findProduct(item.id) && item.qty > 0) : [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
        announce('Браузер не дал сохранить корзину — она очистится после перезагрузки');
    }
    updateCartCount();
}

function addToCart(id) {
    const cart = readCart();
    const item = cart.find((entry) => entry.id === id);
    if (item) {
        item.qty += 1;
    } else {
        cart.push({ id, qty: 1 });
    }
    saveCart(cart);
    announce(`«${findProduct(id).title}» в корзине`);
}

function changeQty(id, delta) {
    const cart = readCart()
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0);
    saveCart(cart);
}

function removeFromCart(id) {
    saveCart(readCart().filter((item) => item.id !== id));
}

function cartLines() {
    return readCart().map((item) => ({ ...item, product: findProduct(item.id) }));
}

function cartTotals(pickup = false) {
    const lines = cartLines();
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const sum = lines.reduce((total, line) => total + line.qty * line.product.price, 0);
    const delivery = pickup || sum === 0 || sum >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PRICE;
    return { count, sum, delivery, total: sum + delivery };
}

function updateCartCount() {
    const { count } = cartTotals();
    document.querySelectorAll('[data-cart-count]').forEach((badge) => {
        badge.textContent = count;
    });
}

function createCartItem({ product, qty }) {
    const item = make('li', 'cart-item');
    const image = createImage(product, '96px');
    image.alt = '';
    const info = make('div');
    const title = make('h2');
    const link = make('a', '', product.title);
    link.href = `product.html?id=${product.id}`;
    title.append(link);
    info.append(title, make('p', 'good-cat', `${formatPrice(product.price)} за шт.`));

    const controls = make('div', 'cart-controls');
    const counter = make('div', 'qty');
    const minus = make('button', '', '−');
    const plus = make('button', '', '+');
    const remove = make('button', 'btn btn-ghost', 'Удалить');
    [[minus, 'minus', 'Уменьшить количество'], [plus, 'plus', 'Увеличить количество'], [remove, 'remove', 'Удалить']]
        .forEach(([button, action, label]) => {
            button.type = 'button';
            button.dataset.action = action;
            button.dataset.id = product.id;
            button.setAttribute('aria-label', `${label}: ${product.title}`);
        });
    minus.disabled = qty === 1;
    const amount = make('output', '', qty);
    amount.setAttribute('aria-label', 'Количество');
    counter.append(minus, amount, plus);
    controls.append(counter, remove, make('p', 'line-sum', formatPrice(product.price * qty)));

    item.append(image, info, controls);
    return item;
}

function renderCartPage() {
    const list = document.querySelector('[data-cart-list]');
    const lines = cartLines();
    list.replaceChildren(...lines.map(createCartItem));
    document.querySelector('[data-cart-empty]').hidden = lines.length > 0;
    document.querySelector('[data-cart-summary]').hidden = lines.length === 0;

    const totals = cartTotals();
    const left = FREE_DELIVERY_FROM - totals.sum;
    document.querySelector('[data-total-count]').textContent = `${totals.count} шт.`;
    document.querySelector('[data-total-sum]').textContent = formatPrice(totals.sum);
    document.querySelector('[data-total-delivery]').textContent = totals.delivery ? formatPrice(totals.delivery) : 'бесплатно';
    document.querySelector('[data-total-grand]').textContent = formatPrice(totals.total);
    document.querySelector('[data-free-hint]').textContent = left > 0
        ? `Добавьте товаров на ${formatPrice(left)} — доставка станет бесплатной`
        : 'Доставка по Москве бесплатная';
}

function initCartPage() {
    const list = document.querySelector('[data-cart-list]');
    if (!list) {
        return;
    }

    list.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) {
            return;
        }
        const id = Number(button.dataset.id);
        const { action } = button.dataset;
        const title = findProduct(id).title;
        if (action === 'remove') {
            removeFromCart(id);
            announce(`«${title}» удалён из корзины`);
        } else {
            changeQty(id, action === 'plus' ? 1 : -1);
        }
        renderCartPage();
        const next = list.querySelector(`[data-action="${action}"][data-id="${id}"]:not(:disabled)`)
            || list.querySelector(`[data-id="${id}"]:not(:disabled)`)
            || list.querySelector('button:not(:disabled)')
            || document.querySelector('[data-cart-empty] a');
        next.focus();
    });

    document.querySelector('[data-cart-clear]').addEventListener('click', () => {
        saveCart([]);
        renderCartPage();
        announce('Корзина очищена');
        document.querySelector('[data-cart-empty] a').focus();
    });

    renderCartPage();
}

function renderOrderSummary(pickup = false) {
    const box = document.querySelector('[data-order-summary]');
    if (!box) {
        return;
    }
    const lines = cartLines();
    const toCatalog = make('a', 'btn btn-ghost', lines.length ? 'Изменить корзину' : 'Перейти в каталог');
    toCatalog.href = lines.length ? 'cart.html' : 'catalog.html';
    if (!lines.length) {
        box.replaceChildren(make('p', 'hint', 'Корзина пуста — можно оставить заявку, менеджер подберёт товары по телефону.'), toCatalog);
        return;
    }

    const list = make('ul', 'summary-list');
    lines.forEach(({ product, qty }) => {
        const row = make('li');
        row.append(make('span', '', `${product.title} × ${qty}`), make('span', '', formatPrice(product.price * qty)));
        list.append(row);
    });

    const totals = cartTotals(pickup);
    const table = make('dl', 'totals');
    [['Товары', formatPrice(totals.sum)], ['Доставка', totals.delivery ? formatPrice(totals.delivery) : 'бесплатно'], ['К оплате', formatPrice(totals.total)]]
        .forEach(([label, value], index) => {
            const isGrand = index === 2;
            table.append(make('dt', isGrand ? 'grand' : '', label), make('dd', isGrand ? 'grand' : '', value));
        });
    box.replaceChildren(list, table, toCatalog);
}
