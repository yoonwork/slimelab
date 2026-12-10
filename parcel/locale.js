'use strict';

const parcelLanguages = new Set([
    'ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'pt-BR', 'fr',
    'de', 'it', 'id', 'th', 'vi', 'ru', 'tr', 'ar',
    'nl', 'sv', 'da', 'nb', 'fi', 'hu', 'cs', 'sk',
    'ro', 'hr', 'el', 'uk', 'ms', 'fil', 'bn', 'mr',
    'ta', 'te', 'fa', 'he', 'ur', 'ca', 'pl', 'hi',
]);

function chooseParcelLanguage() {
    let forced = new URLSearchParams(location.search).get('lang');
    if (!forced) {
        try { forced = localStorage.getItem('slime-lang'); } catch {}
    }
    const preferences = forced ? [forced] : navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const preference of preferences) {
        const tag = String(preference).toLowerCase();
        const base = tag.split('-')[0];
        if (base === 'zh') return /hant|tw|hk|mo/.test(tag) ? 'zh-Hant' : 'zh-Hans';
        if (base === 'pt') return 'pt-BR';
        if (base === 'tl') return 'fil';
        if (base === 'no') return 'nb';
        if (base === 'iw') return 'he';
        if (parcelLanguages.has(base)) return base;
    }
    return 'en';
}

const language = chooseParcelLanguage();
document.documentElement.lang = language;
function format(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}
function applyParcelLabels() {
    for (const el of document.querySelectorAll('[data-text]')) el.textContent = strings[el.dataset.text];
    for (const el of document.querySelectorAll('[data-icon]')) { const n = el.dataset.icon; if (window.pxHas?.(n)) el.replaceChildren(pxIcon(n)); else el.textContent = parcelIcons[n]; } // 12/4 우리 도트 아이콘
    for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', strings[el.dataset.label]);
    for (const el of document.querySelectorAll('[data-alt]')) el.alt = strings[el.dataset.alt];
}

// Ordered classic scripts also work when the game is opened directly from disk.
for (const src of [`strings/${language}.js`, 'engine.js', 'story.js', 'parcel.js']) {
    const script = document.createElement('script');
    script.async = false;
    script.src = src;
    if (src.startsWith('strings/')) script.onload = applyParcelLabels;
    document.head.append(script);
}
