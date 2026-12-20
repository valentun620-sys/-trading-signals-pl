// =============================
// VIP Indicator & Bottom Sheet
// =============================
document.addEventListener("DOMContentLoaded", () => {
    const vipBtn = document.getElementById("vipBtn");
    const vipIndicator = document.getElementById("vipIndicator");
    const sheet = document.getElementById("vipSheet");

    const viewed = localStorage.getItem("vipViewed");
    if (!viewed && vipIndicator) vipIndicator.style.display = "block";

    function openVip(){
        if (vipIndicator) { vipIndicator.style.display = "none"; localStorage.setItem("vipViewed","true"); }
        sheet?.setAttribute("aria-hidden","false");
        document.body.style.overflow = "hidden";
    }
    function closeVip(){
        sheet?.setAttribute("aria-hidden","true");
        document.body.style.overflow = "";
    }

    sheet?.addEventListener("click", (e) => {
        const t = e.target;
        if (t.matches("[data-close]") || t.closest("#vipClose")) closeVip();
    });
    document.getElementById("vipClose")?.addEventListener("click", closeVip);
    document.getElementById("vipLater")?.addEventListener("click", closeVip);

    document.addEventListener("keydown", (e)=>{ if (e.key === "Escape" && sheet && sheet.getAttribute("aria-hidden")==="false") closeVip(); });

    let startY = null;
    sheet?.addEventListener("touchstart", (e)=>{ startY = e.touches[0].clientY; }, {passive:true});
    sheet?.addEventListener("touchmove",  ()=>{}, {passive:true});
    sheet?.addEventListener("touchend",   (e)=>{
        if (startY == null) return;
        const dy = (e.changedTouches[0].clientY - startY);
        if (dy > 80) closeVip();
        startY = null;
    });

    document.getElementById("vipGet")?.addEventListener("click", ()=>{
        localStorage.setItem("vipIntent","1");
        closeVip();
    });
});

// =============================
// Global state (form)
// =============================
let state = {
    pair: null,
    time: null,
    expiry: null,
    expirySeconds: null,
    model: null
};

const DEFAULT_MODEL = "NeuralEdge v2.0";

function ensureDefaultModel(force = false) {
    if (force || !state.model) {
        state.model = DEFAULT_MODEL;
        const mf = document.getElementById("modelField");  if (mf) mf.value = DEFAULT_MODEL;
        const sm = document.getElementById("selectedModel"); if (sm) sm.textContent = DEFAULT_MODEL;
        saveState();
    }
    checkReady();
}

// =============================
// Persistence
// =============================
const STATE_KEY  = "ps_state_v2";
const RESULT_KEY = "ps_last_result_v1";
const LANG_KEY   = "ps_lang_v1";

function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (_) {}
}

function restoreState() {
    try {
        const raw = localStorage.getItem(STATE_KEY);
        if (!raw) return;
        const s = JSON.parse(raw) || {};

        state.pair = s.pair ?? null;
        state.time = s.time ?? null;
        state.expiry = s.expiry ?? null;
        state.expirySeconds = Number.isFinite(s.expirySeconds) ? s.expirySeconds : null;
        state.model = s.model ?? null;

        const setVal = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.value = v; };
        setVal("pairField",  state.pair);
        setVal("timeField",  state.time);
        setVal("modelField", state.model);

        const mSpan = document.getElementById("selectedModel");
        if (mSpan && state.model) mSpan.textContent = state.model;

        checkReady();
    } catch(_) {}
}

function saveResult(res) {
    try { localStorage.setItem(RESULT_KEY, JSON.stringify(res)); } catch (_) {}
}

function restoreResult() {
    try {
        const raw = localStorage.getItem(RESULT_KEY);
        if (!raw) return;
        const r = JSON.parse(raw);

        const dirEl = document.getElementById("sigDirection");
        if (dirEl) {
            dirEl.textContent = i18nFormatDirection(!!r.isBuy);
            dirEl.classList.toggle("buy",  !!r.isBuy);
            dirEl.classList.toggle("sell", !r.isBuy);
        }
        const iconBox = document.getElementById("sigDirIcon");
        if (iconBox) iconBox.innerHTML = r.isBuy ? BUY_SVG : SELL_SVG;

        const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v ?? t("v_dash"); };
        setText("sigPair",     r.pair);
        setText("sigConf",     r.conf);
        setText("sigAcc",      r.acc);
        setText("sigMarket",   i18nMarketOTC(r.market === "OTC"));
        setText("sigStrength", i18nFormatStrength(r.strCode || "Medium"));
        setText("sigVol",      i18nFormatVolume(r.volCode || "Medium"));
        setText("sigTime",     r.time);
        setText("sigValid",    r.valid);

        const viewA = document.getElementById("sigAnalysis");
        const viewR = document.getElementById("sigResult");
        if (viewA && viewR) {
            viewA.style.display = "none";
            viewR.hidden = false;
        }

        const form = document.querySelector(".glass-card");
        if (form) {
            const raise = Math.ceil(form.getBoundingClientRect().height + 16);
            document.body.style.setProperty("--raise", `${raise}px`);
        }
        document.body.classList.add("analysis-open");
    } catch(_) {}
}

// =============================
// Helpers (UI)
// =============================
function selectField(field) {
    if (field === "pair")   { CurrencyPairPopup.open();   return; }
    if (field === "expiry") { CurrencyExpiryPopup.open(); return; }
    if (field === "model")  { return; }

    const value = prompt(`Choose value for: ${field}`);
    if (!value) return;
    state[field] = value;
    const el = document.getElementById(`${field}Field`);
    if (el) el.value = value;
    checkReady();
    saveState();
}

function checkReady() {
    const btn = document.getElementById("getSignalBtn");
    const allFilled = !!(state.pair && state.time && state.model);
    if (!btn) return;
    if (allFilled) {
        btn.classList.add("active");
        btn.removeAttribute("disabled");
    } else {
        btn.classList.remove("active");
        btn.setAttribute("disabled", "true");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const model = state.model || document.getElementById("modelField")?.value || "NeuralEdge v2.0";
    const span = document.getElementById("selectedModel");
    if (span) span.innerText = model;
});

// =============================
// FAQ
// =============================
function toggleFAQ(button) {
    const item = button.closest(".faq-item");
    item.classList.toggle("open");
}

// =============================
// Languages + I18N
// =============================
const SUP_LANGS = [
    { code: "uk", label: "Українська", short: "UK", dir: "ltr" },
    { code: "ru", label: "Русский", short: "RU", dir: "ltr" },
    { code: "pl", label: "Polski", short: "PL", dir: "ltr" },
    { code: "en", label: "English", short: "EN", dir: "ltr" },
];

const langWrap = document.getElementById("langDropdown");
const langBtn  = document.getElementById("langBtn");
const langMenu = document.getElementById("langMenu");
const langFlag = document.getElementById("langFlag");
const langCode = document.getElementById("langCode");

const I18N = {
    // ===== UK =====
    uk: {
        app_title: "Fast_Trade AI",
        lang_select_aria: "Виберіть мову",
        hero_title: "Торгуй з AI",
        hero_sub: "Розумні сигнали для прибуткової торгівлі",
        header_become_vip: "",
        field_pair_label: "Валютна пара",
        field_pair_ph: "Виберіть пару",
        field_expiry_label: "Час експірації",
        field_expiry_ph: "Виберіть час",
        field_model_label: "Модель AI",
        field_model_ph: "Виберіть модель",
        btn_get_signal: "Отримати сигнал",

        signal_title: "Сигнал",
        signal_model_prefix: "Модель:",
        steps_1_t: "Технічний скринінг",
        steps_1_s: "Індикатори, рівні, волатильність",
        steps_2_t: "Розпізнавання патернів",
        steps_2_s: "Тренди, фігури, свічки",
        steps_3_t: "Математичне моделювання",
        steps_3_s: "Ймовірність та ризик",
        steps_4_t: "Генерація сигналу",
        steps_4_s: "Агрегація та нормалізація",
        steps_5_t: "Крос-валідація",
        steps_5_s: "Узгодженість та контроль помилок",

        dir_buy: "КУПІВЛЯ",
        dir_sell: "ПРОДАЖ",
        k_conf: "ВПЕВНЕНІСТЬ",
        k_acc: "ТОЧНІСТЬ",
        k_market: "РИНОК",
        k_strength: "СИЛА",
        k_volume: "ОБСЯГ",
        k_time: "ЧАС",
        k_valid: "ДІЙСНО ДО",
        v_strength_high: "Сильна",
        v_strength_medium: "Середня",
        v_vol_low: "Низький",
        v_vol_medium: "Середній",
        v_vol_high: "Високий",
        v_market_otc: "OTC",
        v_dash: "—",
        btn_repeat: "Повторити",
        btn_reset: "Скинути",

        faq_title: "FAQ",
        faq_q1: "Що таке AI сигнал?",
        faq_a1: "Сигнал генерується штучним інтелектом на основі аналізу ринку.",
        faq_q2: "",
        faq_a2: "",
        faq_q3: "Що таке час експірації?",
        faq_a3: "Момент, коли угода автоматично закривається. Виберіть те, що підходить вашій стратегії.",
        faq_q4: "Чим відрізняються моделі?",
        faq_a4: "Моделі відрізняються продуктивністю та обчислювальною потужністю — очікуйте різні сигнали.",
        faq_q5: "Чи точні сигнали?",
        faq_a5: "Сигнали агрегуються з багатьох ринків для підвищення стабільності.",

        cp_tab_all: "Усі",
        cp_tab_forex: "Форекс",
        cp_tab_crypto: "Крипто",
        cp_tab_otc: "OTC",
        cp_title_all: "Усі",
        cp_title_fiat: "Форекс",
        cp_title_crypto: "Крипто",
        cp_title_otc: "OTC",
        cp_title_fav: "Улюблені",
        cp_title_search: "Пошук",
        cp_search_ph: "Пошук",
        cp_fav_only_title: "Тільки улюблені",
        cp_empty: "Нічого не знайдено",

        ex_title: "Час експірації",
        md_title: "Модель AI",
        md_v1: "NeuralEdge v2.0",
        md_v2: "NeuralEdge v2.0",
        md_vip_note: "",

        vip_sheet_title: "Отримати VIP доступ",
        vip_close_aria: "Закрити",
        vip_hero_badge: "Ексклюзивний доступ",
        vip_hero_h4: "Більше точності. Більше ринків. Менше ризику.",
        vip_hero_sub: "VIP відкриває розширену модель, пріоритетні сигнали та інструменти ризику.",
        vip_compare_free: "Базовий",
        vip_compare_vip: "VIP",
        vip_h3: "Що дає VIP",
        vip_feat_1_t: "+ до 12% ↑ точності",
        vip_feat_1_s: "завдяки ансамблям та калібруванню ймовірностей.",
        vip_feat_2_t: "Пріоритетна доставка",
        vip_feat_2_s: "VIP отримує сигнал першим.",
        vip_feat_3_t: "Посібники з ризику",
        vip_feat_3_s: "адаптивний лот/експірація під волатильність.",
        vip_feat_4_t: "Розширені ринки",
        vip_feat_4_s: "пакети для акцій, індексів, крипто.",
        vip_how_h4: "Як отримати VIP",
        vip_how_p: "Торгуйте на ComfortTrade. VIP надається автоматично за обіг.",
    },

    // ===== RU =====
    ru: {
        app_title: "Fast_Trade AI",
        lang_select_aria: "Выберите язык",
        hero_title: "Торгуй с AI",
        hero_sub: "Умные сигналы для прибыльной торговли",
        header_become_vip: "",
        field_pair_label: "Валютная пара",
        field_pair_ph: "Выберите пару",
        field_expiry_label: "Время экспирации",
        field_expiry_ph: "Выберите время",
        field_model_label: "Модель AI",
        field_model_ph: "Выберите модель",
        btn_get_signal: "Получить сигнал",

        signal_title: "Сигнал",
        signal_model_prefix: "Модель:",
        steps_1_t: "Технический скрининг",
        steps_1_s: "Индикаторы, уровни, волатильность",
        steps_2_t: "Распознавание паттернов",
        steps_2_s: "Тренды, фигуры, свечи",
        steps_3_t: "Математическое моделирование",
        steps_3_s: "Вероятность и риск",
        steps_4_t: "Генерация сигнала",
        steps_4_s: "Агрегация и нормализация",
        steps_5_t: "Кросс-валидация",
        steps_5_s: "Согласованность и контроль ошибок",

        dir_buy: "ПОКУПКА",
        dir_sell: "ПРОДАЖА",
        k_conf: "УВЕРЕННОСТЬ",
        k_acc: "ТОЧНОСТЬ",
        k_market: "РЫНОК",
        k_strength: "СИЛА",
        k_volume: "ОБЪЁМ",
        k_time: "ВРЕМЯ",
        k_valid: "ДЕЙСТВИТЕЛЬНО ДО",
        v_strength_high: "Сильная",
        v_strength_medium: "Средняя",
        v_vol_low: "Низкий",
        v_vol_medium: "Средний",
        v_vol_high: "Высокий",
        v_market_otc: "OTC",
        v_dash: "—",
        btn_repeat: "Повторить",
        btn_reset: "Сбросить",

        faq_title: "FAQ",
        faq_q1: "Что такое AI сигнал?",
        faq_a1: "Сигнал генерируется искусственным интеллектом на основе анализа рынка.",
        faq_q2: "",
        faq_a2: "",
        faq_q3: "Что такое время экспирации?",
        faq_a3: "Момент, когда сделка автоматически закрывается. Выберите то, что подходит вашей стратегии.",
        faq_q4: "Чем отличаются модели?",
        faq_a4: "Модели отличаются производительностью и вычислительной мощностью — ожидайте разные сигналы.",
        faq_q5: "Точны ли сигналы?",
        faq_a5: "Сигналы агрегируются с многих рынков для повышения стабильности.",

        cp_tab_all: "Все",
        cp_tab_forex: "Форекс",
        cp_tab_crypto: "Крипто",
        cp_tab_otc: "OTC",
        cp_title_all: "Все",
        cp_title_fiat: "Форекс",
        cp_title_crypto: "Крипто",
        cp_title_otc: "OTC",
        cp_title_fav: "Избранные",
        cp_title_search: "Поиск",
        cp_search_ph: "Поиск",
        cp_fav_only_title: "Только избранные",
        cp_empty: "Ничего не найдено",

        ex_title: "Время экспирации",
        md_title: "Модель AI",
        md_v1: "NeuralEdge v2.0",
        md_v2: "NeuralEdge v2.0",
        md_vip_note: "",

        vip_sheet_title: "Получить VIP доступ",
        vip_close_aria: "Закрыть",
        vip_hero_badge: "Эксклюзивный доступ",
        vip_hero_h4: "Больше точности. Больше рынков. Меньше риска.",
        vip_hero_sub: "VIP открывает расширенную модель, приоритетные сигналы и инструменты риска.",
        vip_compare_free: "Базовый",
        vip_compare_vip: "VIP",
        vip_h3: "Что даёт VIP",
        vip_feat_1_t: "+ до 12% ↑ точности",
        vip_feat_1_s: "за счёт ансамблей и калибровки вероятностей.",
        vip_feat_2_t: "Приоритетная доставка",
        vip_feat_2_s: "VIP получает сигнал первым.",
        vip_feat_3_t: "Руководства по риску",
        vip_feat_3_s: "адаптивный лот/экспирация под волатильность.",
        vip_feat_4_t: "Расширенные рынки",
        vip_feat_4_s: "пакеты для акций, индексов, крипто.",
        vip_how_h4: "Как получить VIP",
        vip_how_p: "Торгуйте на ComfortTrade. VIP предоставляется автоматически за оборот.",
    },

    // ===== PL =====
    pl: {
        app_title: "Fast_Trade AI",
        lang_select_aria: "Wybierz język",
        hero_title: "Handluj z AI",
        hero_sub: "Inteligentne sygnały dla zyskownego handlu",
        header_become_vip: "",
        field_pair_label: "Para walutowa",
        field_pair_ph: "Wybierz parę",
        field_expiry_label: "Czas wygaśnięcia",
        field_expiry_ph: "Wybierz czas",
        field_model_label: "Model AI",
        field_model_ph: "Wybierz model",
        btn_get_signal: "Pobierz sygnał",

        signal_title: "Sygnał",
        signal_model_prefix: "Model:",
        steps_1_t: "Screening techniczny",
        steps_1_s: "Wskaźniki, poziomy, zmienność",
        steps_2_t: "Rozpoznawanie wzorców",
        steps_2_s: "Trendy, figury, świece",
        steps_3_t: "Modelowanie matematyczne",
        steps_3_s: "Prawdopodobieństwo i ryzyko",
        steps_4_t: "Generowanie sygnału",
        steps_4_s: "Agregacja i normalizacja",
        steps_5_t: "Walidacja krzyżowa",
        steps_5_s: "Spójność i kontrola błędów",

        dir_buy: "KUPNO",
        dir_sell: "SPRZEDAŻ",
        k_conf: "PEWNOŚĆ",
        k_acc: "DOKŁADNOŚĆ",
        k_market: "RYNEK",
        k_strength: "SIŁA",
        k_volume: "WOLUMEN",
        k_time: "CZAS",
        k_valid: "WAŻNE DO",
        v_strength_high: "Silna",
        v_strength_medium: "Średnia",
        v_vol_low: "Niski",
        v_vol_medium: "Średni",
        v_vol_high: "Wysoki",
        v_market_otc: "OTC",
        v_dash: "—",
        btn_repeat: "Powtórz",
        btn_reset: "Resetuj",

        faq_title: "FAQ",
        faq_q1: "Co to jest sygnał AI?",
        faq_a1: "Sygnał generowany przez sztuczną inteligencję na podstawie analizy rynku.",
        faq_q2: "",
        faq_a2: "",
        faq_q3: "Co to jest czas wygaśnięcia?",
        faq_a3: "Moment, w którym transakcja zostaje automatycznie zamknięta.",
        faq_q4: "Czym różnią się modele?",
        faq_a4: "Modele różnią się wydajnością i mocą obliczeniową.",
        faq_q5: "Czy sygnały są dokładne?",
        faq_a5: "Sygnały są agregowane z wielu rynków dla większej stabilności.",

        cp_tab_all: "Wszystkie",
        cp_tab_forex: "Forex",
        cp_tab_crypto: "Krypto",
        cp_tab_otc: "OTC",
        cp_title_all: "Wszystkie",
        cp_title_fiat: "Forex",
        cp_title_crypto: "Krypto",
        cp_title_otc: "OTC",
        cp_title_fav: "Ulubione",
        cp_title_search: "Szukaj",
        cp_search_ph: "Szukaj",
        cp_fav_only_title: "Tylko ulubione",
        cp_empty: "Nic nie znaleziono",

        ex_title: "Czas wygaśnięcia",
        md_title: "Model AI",
        md_v1: "NeuralEdge v2.0",
        md_v2: "NeuralEdge v2.0",
        md_vip_note: "",

        vip_sheet_title: "Uzyskaj dostęp VIP",
        vip_close_aria: "Zamknij",
        vip_hero_badge: "Ekskluzywny dostęp",
        vip_hero_h4: "Większa dokładność. Więcej rynków.",
        vip_hero_sub: "VIP odblokowuje zaawansowany model i priorytetowe sygnały.",
        vip_compare_free: "Podstawowy",
        vip_compare_vip: "VIP",
        vip_h3: "Co daje VIP",
        vip_feat_1_t: "+ do 12% ↑ dokładności",
        vip_feat_1_s: "dzięki ansamblom.",
        vip_feat_2_t: "Dostawa priorytetowa",
        vip_feat_2_s: "VIP otrzymuje sygnał jako pierwszy.",
        vip_feat_3_t: "Przewodniki ryzyka",
        vip_feat_3_s: "adaptacyjna wielkość pod zmienność.",
        vip_feat_4_t: "Rozszerzone rynki",
        vip_feat_4_s: "pakiety akcji, indeksów i krypto.",
        vip_how_h4: "Jak uzyskać VIP",
        vip_how_p: "Handluj na ComfortTrade. VIP przyznawany jest automatycznie za obrót.",
    },

    // ===== EN =====
    en: {
        app_title: "Fast_Trade AI",
        lang_select_aria: "Select language",
        hero_title: "Trade with AI",
        hero_sub: "Smart signals for profitable trading",
        header_become_vip: "",
        field_pair_label: "Currency pair",
        field_pair_ph: "Choose pair",
        field_expiry_label: "Expiry time",
        field_expiry_ph: "Choose time",
        field_model_label: "AI model",
        field_model_ph: "Choose model",
        btn_get_signal: "Get signal",

        signal_title: "Signal",
        signal_model_prefix: "Model:",
        steps_1_t: "Technical screening",
        steps_1_s: "Indicators, levels, volatility",
        steps_2_t: "Pattern recognition",
        steps_2_s: "Trends, figures, candles",
        steps_3_t: "Mathematical modeling",
        steps_3_s: "Probabilities & risk management",
        steps_4_t: "Signal generation",
        steps_4_s: "Aggregation & normalization",
        steps_5_t: "Cross-validation",
        steps_5_s: "Consistency & error control",

        dir_buy: "BUY",
        dir_sell: "SELL",
        k_conf: "CONFIDENCE",
        k_acc: "ACCURACY",
        k_market: "MARKET",
        k_strength: "STRENGTH",
        k_volume: "VOLUME",
        k_time: "TIME",
        k_valid: "VALID UNTIL",
        v_strength_high: "Strong",
        v_strength_medium: "Medium",
        v_vol_low: "Low",
        v_vol_medium: "Medium",
        v_vol_high: "High",
        v_market_otc: "OTC",
        v_dash: "—",
        btn_repeat: "Repeat",
        btn_reset: "Reset",

        faq_title: "FAQ",
        faq_q1: "What is an AI signal?",
        faq_a1: "An AI signal is generated by artificial intelligence based on market analysis.",
        faq_q2: "",
        faq_a2: "",
        faq_q3: "What is expiry time?",
        faq_a3: "The moment when a trade closes automatically. Choose what fits your strategy.",
        faq_q4: "How do models differ?",
        faq_a4: "Models differ in performance and compute — expect different signals.",
        faq_q5: "Are signals accurate?",
        faq_a5: "Signals are aggregated across many markets and venues to increase robustness.",

        cp_tab_all: "All",
        cp_tab_forex: "Forex",
        cp_tab_crypto: "Crypto",
        cp_tab_otc: "OTC",
        cp_title_all: "All",
        cp_title_fiat: "Forex",
        cp_title_crypto: "Crypto",
        cp_title_otc: "OTC",
        cp_title_fav: "Favorites",
        cp_title_search: "Search",
        cp_search_ph: "Search",
        cp_fav_only_title: "Favorites only",
        cp_empty: "Nothing found",

        ex_title: "Expiry time",
        md_title: "AI model",
        md_v1: "NeuralEdge v2.0",
        md_v2: "NeuralEdge v2.0",
        md_vip_note: "",

        vip_sheet_title: "Get VIP access",
        vip_close_aria: "Close",
        vip_hero_badge: "Exclusive access",
        vip_hero_h4: "More accuracy. More markets. Less risk.",
        vip_hero_sub: "VIP unlocks advanced model, priority signals and risk tools.",
        vip_compare_free: "Basic",
        vip_compare_vip: "VIP",
        vip_h3: "What VIP gives",
        vip_feat_1_t: "+ up to 12% ↑ accuracy",
        vip_feat_1_s: "via ensembles & probability calibration.",
        vip_feat_2_t: "Priority delivery",
        vip_feat_2_s: "VIP gets the signal first.",
        vip_feat_3_t: "Risk guides",
        vip_feat_3_s: "adaptive lot/expiry vs volatility.",
        vip_feat_4_t: "Extended markets",
        vip_feat_4_s: "packages for stocks, indices, crypto.",
        vip_how_h4: "How to get VIP",
        vip_how_p: "Keep trading on ComfortTrade. VIP is granted automatically based on your turnover.",
    },
};

function getLangFromURL() {
    try {
        const params = new URLSearchParams(window.location.search);
        const l = params.get("lang");
        if (l && SUP_LANGS.some(x => x.code === l)) return l;
    } catch (_) {}
    return null;
}

const URL_LANG = getLangFromURL();
let CURRENT_LANG = URL_LANG || localStorage.getItem(LANG_KEY) || "uk";

function t(key) {
    const L = I18N[CURRENT_LANG] || I18N.uk;
    return (L && key.split(".").reduce((o,k)=>o?.[k], L)) ?? I18N.en?.[key] ?? "";
}

function applyI18nToDOM() {
    const metaLang = SUP_LANGS.find(x=>x.code===CURRENT_LANG) || SUP_LANGS[0];
    document.documentElement.lang = metaLang.code;
    document.documentElement.dir = metaLang.dir || "ltr";
    document.body.classList.toggle("rtl", metaLang.dir==="rtl");

    try { document.title = t("app_title") || document.title; } catch(_){}

    const vipText = document.getElementById("vipText");
    if (vipText) vipText.textContent = t("header_become_vip");

    document.querySelector("#langMenu")?.setAttribute("aria-label", t("lang_select_aria"));

    document.querySelector(".main-heading h1")?.replaceChildren(t("hero_title"));
    document.querySelector(".main-heading p")?.replaceChildren(t("hero_sub"));

    const pairLabel = document.querySelector('.glass-card .field-block:nth-of-type(1) label');
    const expLabel  = document.querySelector('.glass-card .field-block:nth-of-type(2) label');
    const modelLabel= document.querySelector('.glass-card .field-block:nth-of-type(3) label');
    if (pairLabel) pairLabel.textContent = t("field_pair_label");
    if (expLabel)  expLabel.textContent  = t("field_expiry_label");
    if (modelLabel)modelLabel.textContent = t("field_model_label");

    const pairInput = document.getElementById("pairField");
    const timeInput = document.getElementById("timeField");
    const modelInput= document.getElementById("modelField");
    if (pairInput) pairInput.placeholder = t("field_pair_ph");
    if (timeInput) timeInput.placeholder  = t("field_expiry_ph");
    if (modelInput) modelInput.placeholder= t("field_model_ph");

    const getBtn = document.getElementById("getSignalBtn");
    if (getBtn) getBtn.textContent = t("btn_get_signal");

    document.querySelector(".signal-title span")?.replaceChildren(t("signal_title"));
    const modelPrefix = document.querySelector(".signal-model");
    if (modelPrefix) {
        const curModel = document.getElementById("selectedModel")?.textContent?.trim() || I18N.en.md_v1;
        modelPrefix.replaceChildren(`${t("signal_model_prefix")} `, (()=>{ const s=document.createElement("span"); s.id="selectedModel"; s.textContent=curModel; return s; })());
    }

    const counterLabels = document.querySelectorAll(".rg2-counter .k");
    if (counterLabels[0]) counterLabels[0].textContent = t("k_conf");
    if (counterLabels[1]) counterLabels[1].textContent = t("k_acc");

    const steps = Array.from(document.querySelectorAll("#sigSteps .sig-step"));
    const stepKeys = [
        ["steps_1_t","steps_1_s"],
        ["steps_2_t","steps_2_s"],
        ["steps_3_t","steps_3_s"],
        ["steps_4_t","steps_4_s"],
        ["steps_5_t","steps_5_s"],
    ];
    steps.forEach((li, i)=>{
        const b = li.querySelector("b"); const sub = li.querySelector(".sub");
        if (b)   b.textContent = t(stepKeys[i][0]);
        if (sub) sub.textContent = t(stepKeys[i][1]);
    });

    const rows = Array.from(document.querySelectorAll(".rg2-list .row"));
    const kOrder = ["k_market","k_strength","k_volume","k_time","k_valid"];
    rows.forEach((row, idx)=>{
        const k = row.querySelector(".k");
        if (!k) return;
        k.textContent = t(kOrder[idx]);
    });
    const rep = document.getElementById("sigRepeat");
    const rst = document.getElementById("sigReset");
    if (rep) rep.textContent = t("btn_repeat");
    if (rst) rst.textContent = t("btn_reset");

    const faqTitle = document.querySelector(".faq-title");
    if (faqTitle) faqTitle.textContent = t("faq_title");
    const faqItems = Array.from(document.querySelectorAll(".faq-item"));
    faqItems.forEach((it, i)=>{
        const q = t(`faq_q${i+1}`);
        if (!q) {
            it.style.display = "none";
        } else {
            it.style.display = "block";
            it.querySelector(".faq-question span")?.replaceChildren(q);
            it.querySelector(".faq-answer")?.replaceChildren(t(`faq_a${i+1}`));
        }
    });

    document.getElementById("cpSearch")?.setAttribute("placeholder", t("cp_search_ph"));
    document.getElementById("cpFavOnly")?.setAttribute("title", t("cp_fav_only_title"));

    document.querySelector("#exPopup .ex-title")?.replaceChildren(t("ex_title"));
    document.querySelector("#mdPopup .md-title")?.replaceChildren(t("md_title"));

    document.getElementById("vipTitle")?.replaceChildren(t("vip_sheet_title"));
    document.querySelector('.vip-close')?.setAttribute("aria-label", t("vip_close_aria"));
    document.querySelector(".vip-badge")?.replaceChildren(t("vip_hero_badge"));
    document.querySelector(".vip-hero h4")?.replaceChildren(t("vip_hero_h4"));
    document.querySelector(".vip-sub")?.replaceChildren(t("vip_hero_sub"));
    const vipCards = document.querySelectorAll(".vip-card-title");
    if (vipCards[0]) vipCards[0].textContent = t("vip_compare_free");
    if (vipCards[1]) vipCards[1].textContent = t("vip_compare_vip");

    document.querySelector(".vip-h3")?.replaceChildren(t("vip_h3"));
    const feats = document.querySelectorAll(".vip-feature");
    const ft = ["vip_feat_1_t","vip_feat_2_t","vip_feat_3_t","vip_feat_4_t"];
    const fs = ["vip_feat_1_s","vip_feat_2_s","vip_feat_3_s","vip_feat_4_s"];
    feats.forEach((f, i)=>{
        f.querySelector(".vf-title")?.replaceChildren(t(ft[i]));
        f.querySelector(".vf-sub")?.replaceChildren(t(fs[i]));
    });
    document.querySelector(".vip-how h4")?.replaceChildren(t("vip_how_h4"));
    document.querySelector(".vip-how .vip-how-text")?.replaceChildren(t("vip_how_p"));

    if (window.CurrencyPairPopup && window.CurrencyPairPopup.renderTabs) {
        window.CurrencyPairPopup.renderTabs();
    }
}

function i18nFormatDirection(isBuy){ return isBuy ? t("dir_buy") : t("dir_sell"); }
function i18nFormatStrength(code){ return code==="High" ? t("v_strength_high") : t("v_strength_medium"); }
function i18nFormatVolume(code){ return code==="Low" ? t("v_vol_low") : (code==="High" ? t("v_vol_high") : t("v_vol_medium")); }
function i18nMarketOTC(isOtc){ return isOtc ? t("v_market_otc") : t("v_dash"); }

function setCurrentLang(code) {
    const found = SUP_LANGS.find(l => l.code === code) || SUP_LANGS[0];
    if (langFlag) { langFlag.src = `images/flags/${found.code}.svg`; langFlag.alt = found.short; }
    if (langCode) langCode.textContent = found.short;
    CURRENT_LANG = found.code;
    try { localStorage.setItem(LANG_KEY, found.code); } catch(_) {}
    applyI18nToDOM();
    renderLangMenu();
}

function renderLangMenu() {
    if (!langMenu) return;
    langMenu.innerHTML = "";
    SUP_LANGS.forEach(({ code, label, short }) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.innerHTML = `<img class="lang-flag" src="images/flags/${code}.svg" alt="${short}"> ${label} (${short})`;
        btn.setAttribute("role","option");
        btn.setAttribute("aria-selected", String(code === CURRENT_LANG));
        btn.addEventListener("click", () => {
            setCurrentLang(code);
            langMenu.classList.remove("open");
            langWrap?.classList.remove("open");
            langBtn?.setAttribute("aria-expanded","false");
        });
        li.appendChild(btn);
        langMenu.appendChild(li);
    });
}

langBtn?.addEventListener("click", () => {
    const isOpen = langMenu?.classList.contains("open");
    langMenu?.classList.toggle("open", !isOpen);
    langWrap?.classList.toggle("open", !isOpen);
    langBtn?.setAttribute("aria-expanded", String(!isOpen));
});

document.addEventListener("click", (e) => {
    if (!langWrap || !langMenu) return;
    if (!langWrap.contains(e.target)) {
        langMenu.classList.remove("open");
        langWrap.classList.remove("open");
        langBtn?.setAttribute("aria-expanded","false");
    }
});

renderLangMenu();
setCurrentLang(URL_LANG || localStorage.getItem(LANG_KEY) || "uk");

// =============================
// Direction icons (inline SVG)
// =============================
const SELL_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
  <title>Download-loop SVG Icon</title>
  <g stroke="#ff0000" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
    <path fill="none" stroke-dasharray="14" stroke-dashoffset="14" d="M6 19h12">
      <animate fill="freeze" attributeName="stroke-dashoffset" dur="0.4s" values="14;0"/>
    </path>
    <path fill="#ff0000" d="M12 4 h2 v6 h2.5 L12 14.5M12 4 h-2 v6 h-2.5 L12 14.5">
      <animate attributeName="d" calcMode="linear" dur="1.5s" keyTimes="0;0.7;1" repeatCount="indefinite"
               values="M12 4 h2 v6 h2.5 L12 14.5M12 4 h-2 v6 h-2.5 L12 14.5;
                       M12 4 h2 v3 h2.5 L12 11.5M12 4 h-2 v3 h-2.5 L12 11.5;
                       M12 4 h2 v6 h2.5 L12 14.5M12 4 h-2 v6 h-2.5 L12 14.5"/>
    </path>
  </g>
</svg>`;

const BUY_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
  <title>Upload-loop SVG Icon</title>
  <g stroke="#32ac41" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
    <path fill="none" stroke-dasharray="14" stroke-dashoffset="14" d="M6 19h12">
      <animate fill="freeze" attributeName="stroke-dashoffset" dur="0.4s" values="14;0"/>
    </path>
    <path fill="#32ac41" d="M12 15 h2 v-6 h2.5 L12 4.5M12 15 h-2 v-6 h-2.5 L12 4.5">
      <animate attributeName="d" calcMode="linear" dur="1.5s" keyTimes="0;0.7;1" repeatCount="indefinite"
               values="M12 15 h2 v-6 h2.5 L12 4.5M12 15 h-2 v-6 h-2.5 L12 4.5;
                       M12 15 h2 v-3 h2.5 L12 7.5M12 15 h-2 v-3 h-2.5 L12 7.5;
                       M12 15 h2 v-6 h2.5 L12 4.5M12 15 h-2 v-6 h-2.5 L12 4.5"/>
    </path>
  </g>
</svg>`;

restoreState();
restoreResult();
ensureDefaultModel();

// ===============================
// Currency Pair Popup (ComfortTrade list)
// ===============================
(function(){
    const ASSETS = [
        // ===== FOREX OTC =====
        {id:"EURUSD_OTC", name:"EUR/USD OTC", type:"OTC", cat:"forex"},
        {id:"GBPUSD_OTC", name:"GBP/USD OTC", type:"OTC", cat:"forex"},
        {id:"USDJPY_OTC", name:"USD/JPY OTC", type:"OTC", cat:"forex"},
        {id:"AUDUSD_OTC", name:"AUD/USD OTC", type:"OTC", cat:"forex"},
        {id:"USDCAD_OTC", name:"USD/CAD OTC", type:"OTC", cat:"forex"},
        {id:"USDCHF_OTC", name:"USD/CHF OTC", type:"OTC", cat:"forex"},
        {id:"AUDCAD_OTC", name:"AUD/CAD OTC", type:"OTC", cat:"forex"},
        {id:"AUDCHF_OTC", name:"AUD/CHF OTC", type:"OTC", cat:"forex"},
        {id:"CADJPY_OTC", name:"CAD/JPY OTC", type:"OTC", cat:"forex"},
        {id:"EURJPY_OTC", name:"EUR/JPY OTC", type:"OTC", cat:"forex"},
        {id:"GBPJPY_OTC", name:"GBP/JPY OTC", type:"OTC", cat:"forex"},
        {id:"NZDJPY_OTC", name:"NZD/JPY OTC", type:"OTC", cat:"forex"},
        {id:"EURCHF_OTC", name:"EUR/CHF OTC", type:"OTC", cat:"forex"},
        {id:"EURNZD_OTC", name:"EUR/NZD OTC", type:"OTC", cat:"forex"},
        {id:"GBPAUD_OTC", name:"GBP/AUD OTC", type:"OTC", cat:"forex"},
        {id:"EURAUD_OTC", name:"EUR/AUD OTC", type:"OTC", cat:"forex"},
        {id:"EURCAD_OTC", name:"EUR/CAD OTC", type:"OTC", cat:"forex"},
        {id:"AUDJPY_OTC", name:"AUD/JPY OTC", type:"OTC", cat:"forex"},
        {id:"GBPCAD_OTC", name:"GBP/CAD OTC", type:"OTC", cat:"forex"},
        {id:"GBPCHF_OTC", name:"GBP/CHF OTC", type:"OTC", cat:"forex"},
        {id:"CADCHF_OTC", name:"CAD/CHF OTC", type:"OTC", cat:"forex"},
        {id:"CHFJPY_OTC", name:"CHF/JPY OTC", type:"OTC", cat:"forex"},
        {id:"AUDNZD_OTC", name:"AUD/NZD OTC", type:"OTC", cat:"forex"},
        {id:"GBPNZD_OTC", name:"GBP/NZD OTC", type:"OTC", cat:"forex"},
        {id:"NZDCAD_OTC", name:"NZD/CAD OTC", type:"OTC", cat:"forex"},
        {id:"NZDCHF_OTC", name:"NZD/CHF OTC", type:"OTC", cat:"forex"},
        {id:"EURNOK_OTC", name:"EUR/NOK OTC", type:"OTC", cat:"forex"},
        {id:"USDNOK_OTC", name:"USD/NOK OTC", type:"OTC", cat:"forex"},
        {id:"USDSEK_OTC", name:"USD/SEK OTC", type:"OTC", cat:"forex"},
        {id:"GBPNOK_OTC", name:"GBP/NOK OTC", type:"OTC", cat:"forex"},
        {id:"CHFNOK_OTC", name:"CHF/NOK OTC", type:"OTC", cat:"forex"},
        {id:"UAHUSD_OTC", name:"UAH/USD OTC", type:"OTC", cat:"forex"},
        // ===== FOREX REAL =====
        {id:"AUDUSD_REAL", name:"AUD/USD", type:"REAL", cat:"forex"},
        {id:"EURUSD_REAL", name:"EUR/USD", type:"REAL", cat:"forex"},
        {id:"GBPUSD_REAL", name:"GBP/USD", type:"REAL", cat:"forex"},
        {id:"USDJPY_REAL", name:"USD/JPY", type:"REAL", cat:"forex"},
        {id:"USDCAD_REAL", name:"USD/CAD", type:"REAL", cat:"forex"},
        {id:"EURGBP_REAL", name:"EUR/GBP", type:"REAL", cat:"forex"},
        {id:"EURJPY_REAL", name:"EUR/JPY", type:"REAL", cat:"forex"},
        {id:"EURAUD_REAL", name:"EUR/AUD", type:"REAL", cat:"forex"},
        {id:"EURCAD_REAL", name:"EUR/CAD", type:"REAL", cat:"forex"},
        {id:"GBPJPY_REAL", name:"GBP/JPY", type:"REAL", cat:"forex"},
        {id:"GBPCAD_REAL", name:"GBP/CAD", type:"REAL", cat:"forex"},
        {id:"AUDJPY_REAL", name:"AUD/JPY", type:"REAL", cat:"forex"},
        {id:"AUDCHF_REAL", name:"AUD/CHF", type:"REAL", cat:"forex"},
        {id:"AUDCAD_REAL", name:"AUD/CAD", type:"REAL", cat:"forex"},
        {id:"CADJPY_REAL", name:"CAD/JPY", type:"REAL", cat:"forex"},
        {id:"CADCHF_REAL", name:"CAD/CHF", type:"REAL", cat:"forex"},
        {id:"CHFJPY_REAL", name:"CHF/JPY", type:"REAL", cat:"forex"},
        {id:"EURCHF_REAL", name:"EUR/CHF", type:"REAL", cat:"forex"},
        {id:"GBPAUD_REAL", name:"GBP/AUD", type:"REAL", cat:"forex"},
        // ===== CRYPTO =====
        {id:"BTCUSD_OTC", name:"BTC/USD OTC", type:"OTC", cat:"crypto"},
        {id:"ETHUSD_OTC", name:"ETH/USD OTC", type:"OTC", cat:"crypto"},
        {id:"SOLUSD_OTC", name:"SOL/USD OTC", type:"OTC", cat:"crypto"},
        {id:"BNBUSD_OTC", name:"BNB/USD OTC", type:"OTC", cat:"crypto"},
        // ===== INDEX =====
        {id:"INDEX250_OTC", name:"INDEX 250", type:"OTC", cat:"index"},
        {id:"ASIA200_OTC", name:"ASIA 200", type:"OTC", cat:"index"}
    ];

    const TABS = [
        { id: "all",    titleKey: "cp_tab_all" },
        { id: "forex",  titleKey: "cp_tab_forex" },
        { id: "crypto", titleKey: "cp_tab_crypto" },
        { id: "otc",    titleKey: "cp_tab_otc" }
    ];

    const favKey = "pair_favorites_v1";
    const favSet = new Set(JSON.parse(localStorage.getItem(favKey) || "[]"));
    let currentTab = "all";
    let favOnly = false;
    let query = "";

    const overlay     = document.getElementById("cpPopup");
    const list        = document.getElementById("cpList");
    const leftTitle   = document.getElementById("cpLeftTitle");
    const searchInput = document.getElementById("cpSearch");
    const favOnlyBtn  = document.getElementById("cpFavOnly");
    const tabsHost    = document.getElementById("cpTabs");

    // Вихідні: субота (6) або неділя (0) — REAL пари недоступні (як на ComfortTrade)
    function isWeekend() {
        const d = new Date().getDay();
        return d === 0 || d === 6;
    }

    function open(){ overlay.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden"; render(); }
    function close(){ overlay.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }

    function renderTabs() {
        if (!tabsHost) return;
        tabsHost.innerHTML = TABS.map(tab => {
            const selected = tab.id === currentTab;
            return `<button class="cp-tab" data-tab="${tab.id}" aria-selected="${selected}" title="${t(tab.titleKey)}">${t(tab.titleKey)}</button>`;
        }).join("");
    }

    function getPoolByTab() {
        if (currentTab === "all")    return ASSETS.slice();
        if (currentTab === "forex")  return ASSETS.filter(a => a.cat === "forex");
        if (currentTab === "crypto") return ASSETS.filter(a => a.cat === "crypto");
        if (currentTab === "otc")    return ASSETS.filter(a => a.type === "OTC");
        return ASSETS.slice();
    }

    function render(){
        const q = query.trim().toLowerCase();
        let raw, titleText;

        if (q) {
            titleText = t("cp_title_search");
            raw = ASSETS.filter(a => a.name.toLowerCase().includes(q));
            if (favOnlyBtn) favOnlyBtn.style.display = "none";
        } else {
            titleText = t("cp_tab_" + currentTab);
            raw = getPoolByTab();
            if (favOnlyBtn) favOnlyBtn.style.display = "";
        }

        if (favOnly) raw = raw.filter(a => favSet.has(a.id));

        if (leftTitle) leftTitle.textContent = titleText;

        const weekend = isWeekend();

        list.innerHTML = raw.map(it => {
            const isReal = it.type === "REAL";
            const disabled = weekend && isReal;
            const marketLabel = disabled ? "N/A" : (it.type || "");
            return `
      <div class="cp-item ${disabled ? "is-disabled" : ""}" data-id="${it.id}" ${disabled ? 'data-disabled="1"' : ""}>
        <div class="cp-title">
          <img class="cp-star" data-star data-id="${it.id}" src="images/icons/StarFilled.svg" alt="★" style="opacity:${favSet.has(it.id)?1:.25}" />
          <div class="cp-name">${it.name}</div>
        </div>
        <div class="cp-market">${marketLabel}</div>
      </div>
    `;
        }).join("") || `<div style="padding:24px;color:var(--cp-muted);">${t("cp_empty")}</div>`;

        list.querySelectorAll("[data-star]").forEach(btn=>{
            btn.addEventListener("click", (e)=>{
                e.stopPropagation();
                const id = btn.dataset.id;
                if (favSet.has(id)) favSet.delete(id); else favSet.add(id);
                localStorage.setItem(favKey, JSON.stringify([...favSet]));
                render();
            });
        });

        list.querySelectorAll(".cp-item").forEach(row=>{
            row.addEventListener("click", ()=>{
                if (row.dataset.disabled === "1") return;
                const id = row.dataset.id;
                const item = ASSETS.find(x=>x.id===id);
                if (!item) return;
                state.pair = item.name;
                const field = document.getElementById("pairField");
                if (field) field.value = item.name;
                checkReady();
                saveState();
                close();
            });
        });
    }

    renderTabs();

    tabsHost?.addEventListener("click", (e)=>{
        const tab = e.target.closest(".cp-tab");
        if (!tab) return;
        currentTab = tab.dataset.tab;
        query = "";
        if (searchInput) searchInput.value = "";
        renderTabs();
        render();
    });

    let _st = 0;
    searchInput?.addEventListener("input", ()=>{
        clearTimeout(_st);
        _st = setTimeout(()=>{ query = searchInput.value; render(); }, 100);
    });
    favOnlyBtn?.addEventListener("click", ()=>{ favOnly = !favOnly; favOnlyBtn.setAttribute("aria-pressed", String(favOnly)); render(); });
    overlay?.addEventListener("click", (e)=>{ if (e.target === overlay) close(); });
    document.addEventListener("keydown", (e)=>{ if (e.key==="Escape" && overlay && overlay.getAttribute("aria-hidden")==="false") close(); });

    window.CurrencyPairPopup = { open, close, render, renderTabs };
})();

// =========================
// Expiry Popup
// =========================
(function(){
    const PRESETS = [
        { id:"S5",  label:"S5",  seconds:5 },
        { id:"S15", label:"S15", seconds:15 },
        { id:"S30", label:"S30", seconds:30 },
        { id:"M1",  label:"M1",  seconds:60 },
        { id:"M3",  label:"M3",  seconds:180 },
        { id:"M5",  label:"M5",  seconds:300 },
        { id:"M30", label:"M30", seconds:1800 },
        { id:"H1",  label:"H1",  seconds:3600 },
        { id:"H4",  label:"H4",  seconds:14400 }
    ];

    const overlay = document.getElementById("exPopup");
    const grid    = document.getElementById("exGrid");
    let selectedId = null;

    function open(){
        const field = document.getElementById("timeField");
        const current = (field && field.value) ? field.value : (state.expiry || state.time || null);
        selectedId = current && PRESETS.some(p => p.label === current) ? current : null;
        overlay.setAttribute("aria-hidden","false");
        document.body.style.overflow="hidden";
        render();
    }
    function close(){ overlay.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }

    function render(){
        grid.innerHTML = PRESETS.map(p => `
      <button class="ex-chip" data-id="${p.id}" aria-selected="${p.label===selectedId}">
        ${p.label}
      </button>
    `).join("");

        grid.querySelectorAll(".ex-chip").forEach(btn=>{
            btn.addEventListener("click", ()=>{
                const id = btn.dataset.id;
                const item = PRESETS.find(x=>x.id===id);
                if (!item) return;
                selectedId = item.label;
                setExpiryUI(item);
                close();
            });
        });
    }

    function setExpiryUI(item){
        state.time = item.label;
        state.expiry = item.label;
        state.expirySeconds = item.seconds;
        const targets = [document.getElementById("timeField")].filter(Boolean);
        targets.forEach(el => {
            if ("value" in el) el.value = item.label; else el.textContent = item.label;
        });
        checkReady();
        saveState();
    }

    overlay.addEventListener("click", (e)=>{ if (e.target === overlay) close(); });
    document.addEventListener("keydown", (e)=>{ if (e.key==="Escape" && overlay.getAttribute("aria-hidden")==="false") close(); });
    window.CurrencyExpiryPopup = { open, close };
})();

// ========================
// Model Popup
// ========================
(function(){
    const MODELS = [
        { id: "NE_V1", label: "NeuralEdge v2.0", disabled: false },
        { id: "NE_V2", label: "NeuralEdge v2.0", disabled: true, note: "VIP only" }
    ];

    const overlay = document.getElementById("mdPopup");
    const grid    = document.getElementById("mdGrid");
    let selectedId = null;

    function open(){
        const field = document.getElementById("modelField");
        const current = (field && field.value) ? field.value : (state.model || null);
        selectedId = current && MODELS.some(m => m.label === current) ? current : null;
        overlay.setAttribute("aria-hidden","false");
        document.body.style.overflow="hidden";
        render();
    }
    function close(){ overlay.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }

    function render(){
        grid.innerHTML = MODELS.map(m => `
      <button class="md-chip${m.disabled ? " is-disabled" : ""}" data-id="${m.id}" ${m.disabled ? 'disabled' : ""} aria-selected="${m.label===selectedId}">
        <span>${m.label}</span>
      </button>
    `).join("");

        grid.querySelectorAll(".md-chip").forEach(btn=>{
            btn.addEventListener("click", ()=>{
                const id = btn.dataset.id;
                const item = MODELS.find(x=>x.id===id);
                if (!item || item.disabled) return;
                selectedId = item.label;
                setModelUI(item);
                close();
            });
        });
    }

    function setModelUI(item){
        state.model = item.label;
        const mf = document.getElementById("modelField"); if (mf) mf.value = item.label;
        const sm = document.getElementById("selectedModel"); if (sm) sm.textContent = item.label;
        checkReady();
        saveState();
    }

    overlay.addEventListener("click", (e)=>{ if (e.target === overlay) close(); });
    document.addEventListener("keydown", (e)=>{ if (e.key==="Escape" && overlay.getAttribute("aria-hidden")==="false") close(); });
    window.CurrencyModelPopup = { open, close };
})();

// ===============================================
// Signal flow (analysis -> result)
// ===============================================
(function(){
    const steps = ["A","B","C","D","E"];
    const viewA  = document.getElementById("sigAnalysis");
    const viewR  = document.getElementById("sigResult");
    const q = (id) => document.getElementById(id);

    q("getSignalBtn")?.addEventListener("click", start);
    q("sigRepeat")?.addEventListener("click", start);
    q("sigReset")?.addEventListener("click", resetAll);

    function start(){
        const pair  = q("pairField")?.value.trim();
        const time  = q("timeField")?.value.trim();
        if (!pair || !time) return;

        const form = document.querySelector(".glass-card");
        if (form) {
            const raise = Math.ceil(form.getBoundingClientRect().height + 16);
            document.body.style.setProperty("--raise", `${raise}px`);
        }

        document.body.classList.add("analysis-open");
        viewR.hidden = true;
        viewA.style.display = "";

        resetSigSteps();
        setSigStepsState(0);

        const totalMs = 3400;
        const perStep = Math.floor(totalMs / steps.length);
        const t0 = performance.now();

        const raf = ()=>{
            const elapsed = performance.now() - t0;
            const p = Math.min(1, elapsed / totalMs);
            const idx = Math.min(steps.length-1, Math.floor(elapsed / perStep));
            setSigStepsState(idx);

            if (p >= 1){
                setSigStepsState(_sigSteps.length);
                showResult(pair, time);
            } else {
                requestAnimationFrame(raf);
            }
        };
        requestAnimationFrame(raf);
    }

    function showResult(pair, time){
        const isBuy = Math.random() < 0.5;
        const conf = Math.floor(72 + Math.random()*24);
        const acc  = Math.floor(40 + Math.random()*48);
        const market = /OTC/i.test(pair) ? "OTC" : "REAL";

        let valid = "—";
        try{
            const secs = state.expirySeconds || 300;
            const d = new Date(Date.now() + secs*1000);
            valid = d.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
        }catch(_){}

        const dirEl = document.getElementById("sigDirection");
        if (dirEl) {
            dirEl.textContent = i18nFormatDirection(isBuy);
            dirEl.classList.toggle("buy",  isBuy);
            dirEl.classList.toggle("sell", !isBuy);
        }
        const iconBox = document.getElementById("sigDirIcon");
        if (iconBox) iconBox.innerHTML = isBuy ? BUY_SVG : SELL_SVG;

        document.getElementById("sigMarket").textContent   = i18nMarketOTC(market==="OTC");
        document.getElementById("sigConf").textContent     = conf + "%";
        document.getElementById("sigTime").textContent     = time;
        document.getElementById("sigStrength").textContent = i18nFormatStrength("High");
        document.getElementById("sigPair").textContent     = pair;
        document.getElementById("sigValid").textContent    = valid;
        document.getElementById("sigAcc").textContent      = acc + "%";
        document.getElementById("sigVol").textContent      = i18nFormatVolume("Medium");

        document.getElementById("sigAnalysis").style.display = "none";
        document.getElementById("sigResult").hidden = false;

        saveResult({ isBuy, pair, conf: conf + "%", acc: acc + "%", market, time, valid });
    }

    function resetAll(){
        document.body.classList.remove("analysis-open");
        document.body.style.removeProperty("--raise");
        if (viewA) viewA.style.display = "";
        if (viewR) viewR.hidden = true;
        resetSigSteps();
        state.pair = null; state.time = null;
        document.getElementById("pairField").value = "";
        document.getElementById("timeField").value = "";
        localStorage.removeItem(STATE_KEY);
        localStorage.removeItem(RESULT_KEY);
        checkReady();
    }
})();

const _sigSteps = Array.from(document.querySelectorAll("#sigSteps .sig-step"));
const _sigBar   = document.getElementById("sigProgress");
function setSigStepsState(currentIndex){
    _sigSteps.forEach((el, i)=>{
        el.classList.toggle("is-done", i < currentIndex);
        el.classList.toggle("is-active", i === currentIndex);
    });
    if(_sigBar) _sigBar.style.width = Math.min(100, (currentIndex / _sigSteps.length) * 100) + "%";
}
function resetSigSteps(){ _sigSteps.forEach(el=>el.classList.remove("is-done","is-active")); }

// =============================
// Apply i18n
// =============================
document.addEventListener("DOMContentLoaded", () => {
    applyI18nToDOM();
});
// =============================
// Snowflakes
// =============================
(function(){
    const COUNT = 25;
    const container = document.body;
    const symbols = ["❄", "❅", "❆"];
    for (let i = 0; i < COUNT; i++) {
        const s = document.createElement("div");
        s.className = "snowflake";
        s.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        s.style.left = Math.random() * 100 + "vw";
        s.style.fontSize = (8 + Math.random() * 12) + "px";
        s.style.animationDuration = (6 + Math.random() * 8) + "s";
        s.style.animationDelay = (Math.random() * 5) + "s";
        container.appendChild(s);
    }
})();
