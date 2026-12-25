'use strict';
const NailLocale = (() => {
    const language = nailLanguage;
    document.documentElement.lang = language;
    document.documentElement.dir = ['ar', 'fa', 'he', 'ur'].includes(language) ? 'rtl' : 'ltr';
    if (language === 'ko') return {language, t: key => key};

    const values = NailStrings[language].split('|');
    const table = new Map(NailStrings.ko.split('|').map((key, i) => [key, values[i]]));
    const qualifiersFirst = [
        'en', 'ja', 'zh-Hans', 'zh-Hant', 'tr', 'nl', 'sv', 'da', 'nb', 'fi',
        'hu', 'cs', 'sk', 'hr', 'uk', 'bn', 'mr', 'ta', 'te', 'ur', 'pl', 'hi'
    ].includes(language);
    const compact = /^(ja|zh-)/.test(language);
    for (const {label} of [...CRAFT_PARTS, ...nailParts, ...(window.NAIL_EXTRA_LABELS || []).map(label => ({label}))]) {
        const recipe = label.replace(/ \d+$/, '');
        if (table.has(recipe)) continue;
        const words = recipe.split(' ');
        const terms = words.map(word => table.get(word) ?? word);
        if (!qualifiersFirst) terms.unshift(terms.pop());
        const separator = compact ? '' : language === 'en' ? ' ' : ' · ';
        table.set(recipe, terms.join(separator));
    }
    function translate(key) {
        if (!key || table.has(key)) return table.get(key) ?? key;
        // Catalog variants, polish slots, brush widths and jewelry keep their original numbers.
        const numbered = /^(.*) (\d+%?)$/.exec(key);
        if (numbered) return translate(numbered[1]) + ' ' + numbered[2];
        // Tool/color combinations and design, magnet, file and finger labels.
        for (let split = key.lastIndexOf(' '); split > 0; split = key.lastIndexOf(' ', split - 1)) {
            const first = key.slice(0, split), last = key.slice(split + 1);
            if (!table.has(first) || !table.has(last)) continue;
            const template = table.get('{0} ' + last);
            if (template) return template.replace('{0}', table.get(first));
            return [table.get(first), table.get(last)].join(' · ');
        }
        return key;
    }
    return {language, t: translate};
})();
function t(key) { return NailLocale.t(key); }

document.title = t(document.title);
for (const el of document.querySelectorAll('[aria-label], [alt], [title]')) {
    for (const attr of ['aria-label', 'alt', 'title']) {
        if (el.hasAttribute(attr)) el.setAttribute(attr, t(el.getAttribute(attr)));
    }
}
