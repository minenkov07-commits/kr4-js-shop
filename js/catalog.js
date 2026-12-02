const PAGE_SIZE = 6;
const CARD_SIZES = '(min-width: 900px) 290px, (min-width: 600px) 50vw, 100vw';
const SORTS = {
    popular: () => 0,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title, 'ru'),
    rating: (a, b) => b.rating - a.rating,
};
const DEFAULT_FILTERS = { query: '', category: 'all', sort: 'popular', available: false, shown: PAGE_SIZE };
const catalogState = { ...DEFAULT_FILTERS };

function createImage(product, sizes) {
    const image = make('img');
    image.src = `images/${product.image}-400.jpg`;
    image.srcset = `images/${product.image}-400.jpg 525w, images/${product.image}.jpg 940w`;
    image.sizes = sizes;
    image.alt = product.title;
    image.width = 525;
    image.height = 350;
    image.loading = 'lazy';
    return image;
}

function createPriceRow(product) {
    const row = make('p', 'price-row');
    row.append(make('span', 'price', formatPrice(product.price)));
    if (product.oldPrice) {
        const old = make('s', 'old', formatPrice(product.oldPrice));
        old.prepend(make('span', 'visually-hidden', 'Старая цена: '));
        row.append(old);
    }
    return row;
}

function createStock(product) {
    const stock = make('p', 'stock', product.isAvailable ? 'В наличии' : 'Под заказ, 5–7 дней');
    stock.classList.toggle('stock-no', !product.isAvailable);
    return stock;
}

function createAddButton(product) {
    const button = make('button', 'btn', product.isAvailable ? 'В корзину' : 'Нет в наличии');
    button.type = 'button';
    button.disabled = !product.isAvailable;
    button.addEventListener('click', () => addToCart(product.id));
    return button;
}

function createProductCard(product) {
    const card = make('li', 'good');
    card.append(createImage(product, CARD_SIZES));
    if (product.badge) {
        card.append(make('span', `tag tag-${product.badge}`, BADGES[product.badge]));
    }

    const body = make('div', 'good-body');
    const title = make('h3');
    const link = make('a', '', product.title);
    link.href = `product.html?id=${product.id}`;
    title.append(link);

    const actions = make('div', 'good-actions');
    const quick = make('button', 'btn btn-ghost', 'Быстрый просмотр');
    quick.type = 'button';
    quick.setAttribute('aria-label', `Быстрый просмотр: ${product.title}`);
    quick.addEventListener('click', () => openProductModal(product, quick));
    actions.append(quick, createAddButton(product));

    body.append(
        make('p', 'good-cat', categoryTitle(product.category)),
        title,
        make('p', 'good-desc', product.description),
        createPriceRow(product),
        createStock(product),
        actions,
    );
    card.append(body);
    return card;
}

function getFoundProducts() {
    const query = catalogState.query.trim().toLowerCase();
    const found = products.filter((product) => (catalogState.category === 'all' || product.category === catalogState.category)
        && (!catalogState.available || product.isAvailable)
        && product.title.toLowerCase().includes(query));
    return [...found].sort(SORTS[catalogState.sort]);
}

function describeFilters() {
    const parts = [];
    if (catalogState.query.trim()) {
        parts.push(`по запросу «${catalogState.query.trim()}»`);
    }
    if (catalogState.category !== 'all') {
        parts.push(`в разделе «${categoryTitle(catalogState.category)}»`);
    }
    if (catalogState.available) {
        parts.push('среди товаров в наличии');
    }
    return `Товаров ${parts.join(' ')} нет. Проверьте написание или сбросьте фильтры.`;
}

function renderCatalog() {
    const list = document.querySelector('[data-catalog]');
    const more = document.querySelector('[data-more]');
    const found = getFoundProducts();
    const rest = found.length - catalogState.shown;

    list.replaceChildren(...found.slice(0, catalogState.shown).map(createProductCard));
    document.querySelector('[data-count]').textContent = `Найдено: ${found.length} ${plural(found.length, ['товар', 'товара', 'товаров'])}`;
    document.querySelector('[data-empty]').hidden = found.length > 0;
    document.querySelector('[data-empty-text]').textContent = describeFilters();
    more.hidden = rest <= 0;
    more.textContent = `Показать ещё ${Math.min(rest, PAGE_SIZE)}`;
}

function renderEmptyCategories(form) {
    const chips = CATEGORIES.map((category) => {
        const item = make('li');
        const button = make('button', '', category.title);
        button.type = 'button';
        button.addEventListener('click', () => {
            form.reset();
            catalogState.category = category.id;
            form.elements.category.value = category.id;
            renderCatalog();
            document.querySelector('[data-catalog] a').focus();
        });
        item.append(button);
        return item;
    });
    document.querySelector('[data-empty-categories]').replaceChildren(...chips);
}

function initCatalog() {
    const list = document.querySelector('[data-catalog]');
    if (!list) {
        return;
    }
    const form = document.querySelector('[data-filters]');
    const { query, category, sort, available } = form.elements;
    const fromUrl = new URLSearchParams(window.location.search).get('category');
    if (CATEGORIES.some((item) => item.id === fromUrl)) {
        catalogState.category = fromUrl;
        category.value = fromUrl;
    }

    const update = (changes) => {
        Object.assign(catalogState, changes, { shown: PAGE_SIZE });
        renderCatalog();
    };
    query.addEventListener('input', () => update({ query: query.value }));
    category.addEventListener('change', () => update({ category: category.value }));
    sort.addEventListener('change', () => update({ sort: sort.value }));
    available.addEventListener('change', () => update({ available: available.checked }));
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('reset', () => update(DEFAULT_FILTERS));

    document.querySelector('[data-reset]').addEventListener('click', () => {
        form.reset();
        query.focus();
    });
    document.querySelector('[data-more]').addEventListener('click', () => {
        const firstNew = catalogState.shown;
        catalogState.shown += PAGE_SIZE;
        renderCatalog();
        list.children[firstNew].querySelector('a').focus();
    });

    renderEmptyCategories(form);
    renderCatalog();
}

function renderPopular() {
    const list = document.querySelector('[data-popular]');
    if (list) {
        list.replaceChildren(...POPULAR_IDS.map(findProduct).map(createProductCard));
    }
}

function createSpecsTable(product) {
    const section = make('section', 'section wrap');
    section.setAttribute('aria-labelledby', 'specs-title');
    const heading = make('h2', '', 'Характеристики');
    heading.id = 'specs-title';

    const wrapper = make('div', 'table-wrapper');
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-labelledby', 'specs-title');
    const table = make('table', 'product-table');
    const head = make('thead');
    const headRow = make('tr');
    ['Параметр', 'Значение'].forEach((text) => {
        const cell = make('th', '', text);
        cell.scope = 'col';
        headRow.append(cell);
    });
    head.append(headRow);
    const body = make('tbody');
    product.specs.forEach(([name, value]) => {
        const row = make('tr');
        const nameCell = make('th', '', name);
        nameCell.scope = 'row';
        row.append(nameCell, make('td', '', value));
        body.append(row);
    });
    table.append(head, body);
    wrapper.append(table);
    section.append(heading, make('p', 'table-hint', 'Таблицу можно прокрутить вбок.'), wrapper);
    return section;
}

function createNotFound() {
    const box = make('div', 'wrap empty');
    const home = make('a', 'btn', 'Перейти в каталог');
    home.href = 'catalog.html';
    box.append(make('h1', '', 'Товар не найден'), make('p', '', 'Возможно, ссылка устарела или товар сняли с продажи.'), home);
    return box;
}

function renderProductPage() {
    const root = document.querySelector('[data-product]');
    if (!root) {
        return;
    }
    const id = Number(new URLSearchParams(window.location.search).get('id') || 1);
    const product = findProduct(id);
    const current = document.querySelector('.crumbs [aria-current]');
    if (!product) {
        document.title = 'Товар не найден — СпортБаза';
        current.textContent = 'Товар не найден';
        root.replaceChildren(createNotFound());
        document.querySelector('[data-related-section]').hidden = true;
        return;
    }

    document.title = `${product.title} — СпортБаза`;
    current.textContent = product.title;

    const article = make('article', 'wrap product');
    const picture = make('picture', 'product-photo');
    const source = make('source');
    source.media = '(min-width: 600px)';
    source.srcset = `images/${product.image}.jpg`;
    const image = createImage(product, '100vw');
    image.removeAttribute('srcset');
    image.loading = 'eager';
    image.fetchPriority = 'high';
    picture.append(source, image);

    const buy = make('div', 'product-buy');
    const actions = make('div', 'buy-actions');
    const toCart = make('a', 'btn btn-ghost', 'Перейти в корзину');
    toCart.href = 'cart.html';
    actions.append(createAddButton(product), toCart);
    buy.append(
        make('p', 'good-cat', `${categoryTitle(product.category)} · рейтинг ${product.rating.toLocaleString('ru-RU')} из 5`),
        make('h1', '', product.title),
        createPriceRow(product),
        createStock(product),
        make('p', '', product.description),
        actions,
    );
    article.append(picture, buy);
    root.replaceChildren(article, createSpecsTable(product));

    const related = [
        ...products.filter((item) => item.category === product.category && item.id !== id),
        ...products.filter((item) => item.category !== product.category),
    ].slice(0, 4);
    document.querySelector('[data-related]').replaceChildren(...related.map(createProductCard));
}
