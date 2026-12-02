const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-zа-яё]{2,}$/i;
const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё\s-]+$/;
const FORM_FIELDS = {
    order: ['name', 'phone', 'email', 'address', 'consent'],
    feedback: ['name', 'email', 'topic', 'message'],
};

const RULES = {
    name(value) {
        if (value.trim().length < 2) {
            return 'Введите имя — хотя бы 2 буквы';
        }
        return NAME_PATTERN.test(value.trim()) ? '' : 'Имя может содержать только буквы, пробел и дефис';
    },
    phone(value) {
        const digits = value.replace(/\D/g, '');
        if (!digits) {
            return 'Введите телефон';
        }
        return /^[78]\d{10}$/.test(digits) ? '' : 'Нужно 11 цифр, например +7 900 123-45-67';
    },
    email(value) {
        if (!value.trim()) {
            return 'Введите электронную почту';
        }
        return EMAIL_PATTERN.test(value.trim()) ? '' : 'Проверьте адрес — нужен вид name@mail.ru';
    },
    address(value, form) {
        return form.elements.delivery.value === 'courier' && value.trim().length < 5 ? 'Укажите улицу и дом для курьера' : '';
    },
    consent(value, form) {
        return form.elements.consent.checked ? '' : 'Без согласия мы не сможем обработать заявку';
    },
    topic(value) {
        return value ? '' : 'Выберите тему обращения';
    },
    message(value) {
        return value.trim().length < 10 ? 'Напишите сообщение — хотя бы 10 символов' : '';
    },
};

function validateField(form, name) {
    const field = form.elements[name];
    const message = RULES[name](field.value, form);
    form.querySelector(`[data-error-for="${name}"]`).textContent = message;
    if (message) {
        field.setAttribute('aria-invalid', 'true');
    } else {
        field.removeAttribute('aria-invalid');
    }
    return !message;
}

function successText(form) {
    const name = form.elements.name.value.trim();
    if (form.dataset.validate === 'order') {
        return `${name}, заявка принята. Менеджер позвонит на номер ${form.elements.phone.value.trim()} в течение 15 минут.`;
    }
    return `${name}, спасибо! Ответим на ${form.elements.email.value.trim()} в течение рабочего дня.`;
}

function syncDelivery(form) {
    const pickup = form.elements.delivery.value === 'pickup';
    form.querySelector('[data-address]').hidden = pickup;
    if (pickup) {
        validateField(form, 'address');
    }
    renderOrderSummary(pickup);
}

function sendForm(form) {
    const button = form.querySelector('[type="submit"]');
    const success = form.querySelector('[data-success]');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Отправляем…';

    setTimeout(() => {
        success.textContent = successText(form);
        success.hidden = false;
        if (form.dataset.validate === 'order') {
            saveCart([]);
        }
        form.reset();
        if (form.elements.delivery) {
            syncDelivery(form);
        }
        button.disabled = false;
        button.textContent = label;
        success.focus();
    }, 700);
}

function initForm(form) {
    const fields = FORM_FIELDS[form.dataset.validate];
    const success = form.querySelector('[data-success]');

    fields.forEach((name) => {
        const field = form.elements[name];
        const live = field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input';
        field.addEventListener(live, () => {
            success.hidden = true;
            if (field.hasAttribute('aria-invalid')) {
                validateField(form, name);
            }
        });
        field.addEventListener('blur', () => {
            if (field.value.trim() && live === 'input') {
                validateField(form, name);
            }
        });
    });

    if (form.elements.delivery) {
        form.elements.delivery.forEach((radio) => radio.addEventListener('change', () => syncDelivery(form)));
        syncDelivery(form);
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const invalid = fields.filter((name) => !validateField(form, name));
        if (invalid.length) {
            success.hidden = true;
            form.elements[invalid[0]].focus();
            announce(`Форма не отправлена: ${invalid.length} ${plural(invalid.length, ['поле требует', 'поля требуют', 'полей требуют'])} исправления`);
            return;
        }
        sendForm(form);
    });
}
