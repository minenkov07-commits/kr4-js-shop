const THEME_KEY = 'sportbaza-theme';
const priceFormat = new Intl.NumberFormat('ru-RU');

function formatPrice(value) {
    return `${priceFormat.format(value)} ₽`;
}

function plural(count, [one, few, many]) {
    const last = count % 10;
    const lastTwo = count % 100;
    if (last === 1 && lastTwo !== 11) {
        return one;
    }
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
        return few;
    }
    return many;
}

function findProduct(id) {
    return products.find((product) => product.id === id);
}

function categoryTitle(id) {
    return CATEGORIES.find((category) => category.id === id)?.title ?? '';
}

function make(tag, className = '', text) {
    const element = document.createElement(tag);
    if (className) {
        element.classList.add(...className.split(' '));
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

function announce(message) {
    const status = document.querySelector('[data-status]');
    status.textContent = '';
    requestAnimationFrame(() => {
        status.textContent = message;
    });
}

function initTheme() {
    const toggle = document.querySelector('[data-theme-toggle]');
    const apply = (theme) => {
        document.documentElement.dataset.theme = theme;
        toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    };
    apply(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    toggle.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        apply(next);
        try {
            localStorage.setItem(THEME_KEY, next);
        } catch {
            announce('Тема включена до перезагрузки страницы');
        }
    });
}

initTheme();
updateCartCount();
initModal();
renderPopular();
initCatalog();
renderProductPage();
initCartPage();
renderOrderSummary();
document.querySelectorAll('[data-validate]').forEach(initForm);
