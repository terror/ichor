'use strict';

let state = SEED | 0;

const word = () => {
  state = Math.imul(state ^ state >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0;
  let mixed = state;
  mixed = Math.imul(mixed ^ mixed >>> 12, 0x297a2d39);
  return (mixed ^ mixed >>> 15) >>> 0;
};
const below = (limit) => word() % limit;
const pick = (choices) => choices[below(choices.length)];
const between = (low, high) => low + below(high - low + 1);
const chance = (percent) => below(100) < percent;

const LOCALES = ['en', 'en', 'en-US', 'en-GB', 'en-IN', 'en-CA', 'en-AU', 'en-ZA', 'en-001', 'en-150', 'de', 'de-AT', 'de-CH', 'fr', 'fr-CA', 'fr-CH', 'es', 'es-MX', 'es-419', 'es-AR', 'es-US', 'pt', 'pt-PT', 'it', 'nl', 'sv', 'nb', 'nn', 'no', 'da', 'fi', 'is', 'et', 'lv', 'lt', 'pl', 'cs', 'sk', 'sl', 'hr', 'bs', 'bs-Cyrl', 'sr', 'sr-Latn', 'sr-Cyrl-BA', 'mk', 'bg', 'ru', 'uk', 'be', 'kk', 'uz', 'uz-Cyrl', 'uz-Arab', 'az', 'tr', 'el', 'hu', 'ro', 'sq', 'ga', 'gd', 'cy', 'br', 'eu', 'ca', 'gl', 'mt', 'lb', 'ar', 'ar-EG', 'ar-SA', 'ar-MA', 'ar-AE', 'fa', 'fa-AF', 'ps', 'ur', 'ur-IN', 'he', 'yi', 'hi', 'hi-Latn', 'bn', 'bn-IN', 'ta', 'te', 'ml', 'kn', 'mr', 'gu', 'pa', 'pa-Arab', 'ne', 'si', 'as', 'or', 'th', 'lo', 'km', 'my', 'vi', 'id', 'ms', 'fil', 'jv', 'ja', 'ko', 'zh', 'zh-Hans', 'zh-Hant', 'zh-Hant-HK', 'zh-TW', 'zh-HK', 'yue', 'yue-Hans', 'mn', 'ka', 'hy', 'am', 'ti', 'sw', 'ha', 'yo', 'ig', 'zu', 'xh', 'af', 'so', 'om', 'rw', 'ak', 'ff-Adlm', 'dz', 'bo', 'ug', 'ckb', 'ks', 'sd', 'sd-Deva', 'sat', 'mni', 'chr', 'haw', 'mi', 'to', 'fo', 'se', 'dsb', 'hsb', 'rm', 'fur', 'sc', 'wo', 'tk', 'tg', 'ky', 'tt', 'ast', 'ia', 'ie', 'kok', 'nds', 'vec', 'xnr', 'nqo', 'lkt', 'gsw', 'mgo', 'vai', 'shi', 'zgh', 'luy', 'eo', 'cv', 'und', 'xx', 'sh', 'iw', 'tl', 'mo', 'zh-Latn-CN', 'en-US-posix', 'ca-ES-valencia', 'cmn', 'en-DK', 'en-SE', 'en-NL', 'es-ES', 'es-BO', 'pt-AO', 'pt-MO', 'nl-BE', 'fr-BE', 'fr-MA', 'it-CH', 'ro-MD', 'ru-UA', 'sv-FI', 'ms-Arab', 'ms-BN', 'sw-KE', 'ta-MY', 'ko-KP', 'ln', 'mg', 'ee', 'lg', 'kea', 'ku', 'szl', 'syr', 'blo', 'csw'];
const SYSTEMS = ['arab', 'arabext', 'latn', 'beng', 'deva', 'hanidec', 'thai', 'mymr', 'tibt', 'fullwide', 'mathsans', 'adlm', 'nkoo', 'olck', 'segment', 'roman', 'hant', 'native', 'traditio', 'finance', 'foo'];
const CALENDARS = ['gregory', 'iso8601', 'buddhist', 'chinese', 'coptic', 'dangi', 'ethioaa', 'ethiopic', 'hebrew', 'indian', 'islamic', 'islamic-civil', 'islamic-umalqura', 'islamic-tbla', 'islamic-rgsa', 'islamicc', 'japanese', 'persian', 'roc', 'foo'];
const COLLATIONS = ['standard', 'search', 'phonebk', 'pinyin', 'stroke', 'zhuyin', 'trad', 'compat', 'dict', 'emoji', 'eor', 'searchjl', 'unihan', 'foo'];
const CURRENCIES = ['USD', 'EUR', 'JPY', 'GBP', 'INR', 'CNY', 'KRW', 'BHD', 'CLF', 'CHF', 'BRL', 'TWD', 'HKD', 'ILS', 'RUB', 'VND', 'XAF', 'XOF', 'IQD', 'IRR', 'TND', 'KWD', 'ISK', 'HUF', 'CZK', 'PLN', 'SEK', 'NOK', 'MXN', 'CAD', 'AUD', 'usd', 'XXX', 'ABC', 'DEM', 'UYW', 'MGA', 'LYD', 'AFN', 'ZWL', 'VES', 'BYN', 'GEL', 'NGN'];
const UNITS = ['acre', 'bit', 'byte', 'celsius', 'centimeter', 'day', 'degree', 'fahrenheit', 'fluid-ounce', 'foot', 'gallon', 'gigabit', 'gigabyte', 'gram', 'hectare', 'hour', 'inch', 'kilobit', 'kilobyte', 'kilogram', 'kilometer', 'liter', 'megabit', 'megabyte', 'meter', 'microsecond', 'mile', 'mile-scandinavian', 'milliliter', 'millimeter', 'millisecond', 'minute', 'month', 'nanosecond', 'ounce', 'percent', 'petabyte', 'pound', 'second', 'stone', 'terabit', 'terabyte', 'week', 'yard', 'year'];
const ZONES = ['UTC', 'GMT', 'Etc/UTC', 'Etc/GMT', 'Etc/GMT+5', 'Etc/GMT-14', 'America/New_York', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'America/Halifax', 'America/St_Johns', 'America/Argentina/Buenos_Aires', 'America/Mexico_City', 'America/Bogota', 'America/Caracas', 'Europe/London', 'Europe/Dublin', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow', 'Europe/Kiev', 'Europe/Kyiv', 'Europe/Istanbul', 'Africa/Cairo', 'Africa/Casablanca', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Calcutta', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Singapore', 'Asia/Tehran', 'Asia/Jerusalem', 'Asia/Riyadh', 'Asia/Yangon', 'Australia/Sydney', 'Australia/Lord_Howe', 'Australia/Eucla', 'Pacific/Auckland', 'Pacific/Chatham', 'Pacific/Apia', 'Pacific/Kiritimati', 'Pacific/Honolulu', 'Antarctica/Troll', '+05:30', '-08:00', '+00:01', '-0330', '+14', 'utc', 'america/new_york', 'Foo/Bar', '+24:00', 'EST', 'EST5EDT', 'PST8PDT', 'MST', 'CET'];
const NUMBER_TEXT = ['1.5', '0.000000001', '123456789012345678901234567890.123456789', '-0', '1e3', '1e-10', 'Infinity', '-Infinity', 'NaN', '0x1f', '', ' 12 ', 'foo', '1.0000', '99999999999999999999', '-1e400', '1e-400', '9.995', '0.5'];

const odd = (values) => chance(3) ? pick(['', 'foo', undefined, null, 0, true]) : pick(values);
const extension = () => {
  const parts = [];
  if (chance(40)) parts.push('nu-' + pick(SYSTEMS));
  if (chance(25)) parts.push('ca-' + pick(CALENDARS));
  if (chance(15)) parts.push('hc-' + pick(['h11', 'h12', 'h23', 'h24', 'foo']));
  if (chance(15)) parts.push('co-' + pick(COLLATIONS));
  if (chance(10)) parts.push(pick(['kn', 'kn-true', 'kn-false', 'kf-upper', 'kf-lower', 'kf-false']));
  if (chance(8)) parts.push(pick(['fw-mon', 'fw-sun', 'rg-gbzzzz', 'rg-uszzzz', 'sd-gbsct', 'cu-eur', 'ms-ussystem', 'tz-usnyc', 'va-posix', 'lb-strict', 'lw-phrase', 'ss-none', 'em-emoji', 'dx-thai', 'cf-account']));
  return parts.length ? '-u-' + parts.join('-') : '';
};
const SERVICES = ['Collator', 'DateTimeFormat', 'DisplayNames', 'DurationFormat', 'ListFormat', 'NumberFormat', 'PluralRules', 'RelativeTimeFormat', 'Segmenter'];
const shared = new Map(SERVICES.map((name) => [name, []]));
if (typeof PATHS === 'string') for (const line of PATHS.split('\n')) {
  const [kind, name, locale] = line.split(' ');
  if (kind === 'locale') shared.get(name).push(locale);
}
const locale = (name) => pick(shared.get(name)) + (chance(40) ? extension() : '');
const locales = (name) => chance(90) ? locale(name) : chance(50) ? [locale(name), locale(name)] : pick([[], undefined, ['xx', 'de'], ['tlh', 'fr-CA']]);

const letters = (low, high) => Array.from({ length: between(low, high) }, () => String.fromCharCode(97 + below(26))).join('');
const subtag = (low, high) => Array.from({ length: between(low, high) }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[below(36)]).join('');
const tag = () => {
  if (chance(8)) return pick(['i-klingon', 'zh-min-nan', 'no-bok', 'x-foo', 'en-x-foo-bar', 'sgn-BE-FR', 'i-default', 'zh-guoyu', 'en-a-bbb-x-a-ccc', 'de-1996', 'de-1901-1996', 'sl-rozaj-biske', 'hy-arevela', 'hy-arevmda', 'ja-latn-hepburn-heploc', 'sr-CS', 'ru-SU', 'en-840', 'uz-860', 'und-SU', 'und-Armn-SU', 'aa-saaho', 'cel-gaulish', 'en-GB-oed', 'zh-cmn-Hans', 'zh-gan', '']);
  let text = chance(80) ? pick(LOCALES) : pick([() => letters(2, 3), () => letters(5, 8), () => letters(4, 4), () => 'und'])();
  if (chance(25)) text += '-' + pick(['Latn', 'Cyrl', 'Arab', 'Hans', 'hant', 'QAAA', 'Zzzz', 'Qaai', letters(4, 4)]);
  if (chance(35)) text += '-' + pick(['US', 'GB', 'uk', 'DD', 'YU', 'SU', 'TP', 'BU', 'FX', 'NT', '419', '001', '150', '830', '890', '172', 'AN', 'CS', 'ZZ', letters(2, 2)]);
  if (chance(20)) text += '-' + pick(['valencia', 'posix', '1996', 'fonipa', 'rozaj', 'polytoni', 'heploc', 'arevela', subtag(5, 8)]);
  if (chance(30)) text += extension();
  if (chance(10)) text += '-t-' + pick(['en', 'de-latn', 'ja-t0-foo', 'en-us-m0-names', 'k0-foobar', 'ru-m0-alaloc-2007', 'iw', 'hi-latn-h0-hybrid']);
  if (chance(6)) text += '-' + pick(['a-foo', 'b-bar-baz', 'z-zz-foo', 'x-foo', 'x-a-b', 'u', 'u-foo', 'u-foo-bar-ca-gregory', 'u-ca', 'u-kn-yes', 'u-kb-true', 'u-tz-cnckg', 'u-ca-ethiopic-amete-alem', 'u-ks-primary', 'u-ms-imperial', 'u-tz-eire']);
  return chance(20) ? text.toUpperCase() : text;
};

const some = (percent, entries) => {
  const options = {};
  for (const [name, make] of entries) if (chance(percent)) options[name] = make();
  return options;
};
const one = (values) => () => odd(values);

const digits = () => {
  const options = {};
  if (chance(25)) options.minimumIntegerDigits = pick([1, 2, 3, 5, 21, 0, 22]);
  if (chance(30)) options.minimumFractionDigits = pick([0, 1, 2, 3, 5, 20, 100, 101]);
  if (chance(35)) options.maximumFractionDigits = pick([0, 1, 2, 3, 4, 8, 20, 100, -1]);
  if (chance(20)) options.minimumSignificantDigits = pick([1, 2, 3, 5, 21, 0]);
  if (chance(25)) options.maximumSignificantDigits = pick([1, 2, 3, 4, 8, 21, 22]);
  if (chance(20)) options.roundingPriority = odd(['auto', 'morePrecision', 'lessPrecision']);
  if (chance(40)) options.roundingMode = odd(['ceil', 'floor', 'expand', 'trunc', 'halfCeil', 'halfFloor', 'halfExpand', 'halfTrunc', 'halfEven']);
  if (chance(20)) options.roundingIncrement = pick([1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 3]);
  if (chance(15)) options.trailingZeroDisplay = odd(['auto', 'stripIfInteger']);
  return options;
};
const numberOptions = () => {
  const options = chance(60) ? digits() : {};
  const style = chance(75) ? pick(['decimal', 'percent', 'currency', 'currency', 'unit', 'unit']) : undefined;
  if (style) options.style = style;
  if (style === 'currency' && chance(97) || chance(3)) options.currency = pick(CURRENCIES);
  if (chance(style === 'currency' ? 50 : 3)) options.currencyDisplay = odd(['symbol', 'narrowSymbol', 'code', 'name']);
  if (chance(style === 'currency' ? 40 : 3)) options.currencySign = odd(['standard', 'accounting']);
  if (style === 'unit' && chance(97) || chance(3)) options.unit = chance(70) ? pick(UNITS) : pick(UNITS) + '-per-' + pick(UNITS);
  if (chance(style === 'unit' ? 70 : 3)) options.unitDisplay = odd(['short', 'narrow', 'long']);
  if (chance(35)) options.notation = odd(['standard', 'scientific', 'engineering', 'compact', 'compact']);
  if (chance(25)) options.compactDisplay = odd(['short', 'long']);
  if (chance(30)) options.signDisplay = odd(['auto', 'never', 'always', 'exceptZero', 'negative']);
  if (chance(25)) options.useGrouping = pick([true, false, 'always', 'auto', 'min2', 'true', 'false', undefined, null, 'foo']);
  if (chance(12)) options.numberingSystem = pick(SYSTEMS);
  if (chance(5)) options.localeMatcher = odd(['lookup', 'best fit']);
  return options;
};
const number = () => {
  const roll = below(20);
  if (roll < 5) return between(-20, 2000);
  if (roll < 10) return (chance(50) ? 1 : -1) * below(1e6) / pick([1, 10, 100, 1000, 7, 4]);
  if (roll < 13) return (chance(70) ? 1 : -1) * (1 + below(9999) / 1000) * 10 ** between(-10, 22);
  if (roll < 15) return pick([0, -0, NaN, Infinity, -Infinity, 1, 0.5, 1.5, 2.5, 0.05, 999.5, 999999, 1e21, 1e-7, 5e-324, 1.7976931348623157e308, 0.995, 1.005]);
  if (roll < 18) return BigInt(below(1e9)) * 10n ** BigInt(below(20)) * (chance(70) ? 1n : -1n);
  return pick(NUMBER_TEXT);
};

const STYLES = ['full', 'long', 'medium', 'short'];
const dateOptions = () => {
  const options = {};
  if (chance(35)) {
    if (chance(70)) options.dateStyle = odd(STYLES);
    if (chance(60)) options.timeStyle = odd(STYLES);
  }
  if (Object.keys(options).length === 0 || chance(4)) {
    const date = pick(['', '', 'y', 'yM', 'yM', 'yMd', 'yMd', 'yMd', 'yMdE', 'yMdE', 'Md', 'MdE', 'M', 'd', 'E', 'Gy', 'GyM', 'GyMd', 'GyMdE']);
    const time = pick(date ? ['', '', '', 'h', 'hm', 'hm', 'hms'] : ['h', 'hm', 'hm', 'hms', 'hmsS', 'ms', 'hB', 'hmB', '']);
    const named = /[yd]/.test(date) ? ['2-digit', 'numeric', 'short', 'long', 'long'] : ['2-digit', 'numeric', 'narrow', 'short', 'long'];
    if (date.includes('E')) options.weekday = odd(['narrow', 'short', 'long']);
    if (date.includes('G')) options.era = odd(['narrow', 'short', 'long']);
    if (date.includes('y')) options.year = odd(['2-digit', 'numeric', 'numeric']);
    if (date.includes('M')) options.month = odd(named);
    if (date.includes('d')) options.day = odd(['2-digit', 'numeric']);
    if (time.includes('B')) options.dayPeriod = odd(['narrow', 'short', 'long']);
    if (time.includes('h')) options.hour = odd(['2-digit', 'numeric']);
    if (time.includes('m')) options.minute = odd(['2-digit', 'numeric']);
    if (time.includes('s')) options.second = odd(['2-digit', 'numeric']);
    if (time.includes('S')) options.fractionalSecondDigits = pick([1, 2, 3, 0, 4]);
    if (/m/.test(time) && chance(20)) options.timeZoneName = odd(['short', 'long', 'shortOffset', 'longOffset', 'shortGeneric', 'longGeneric']);
  }
  if (chance(15)) options.hour12 = pick([true, false]);
  if (chance(15)) options.hourCycle = odd(['h11', 'h12', 'h23', 'h24']);
  if (chance(12)) options.calendar = pick(CALENDARS);
  if (chance(12)) options.numberingSystem = pick(SYSTEMS);
  if (chance(4)) options.formatMatcher = odd(['basic', 'best fit']);
  options.timeZone = pick(ZONES);
  return options;
};
const stamp = () => chance(75) ? between(-631152000, 0) * -1000 + below(2000) * 86400000 : pick([0, -1, 8.64e15, -8.64e15, NaN, 1e12, -62135596800000, -62198755200000, 1711846800000, 951782400000, -12219292800000, 32503680000000, below(2e9) * -10000]);
const near = (time) => time + pick([0, 1, 500, 1000, 60000, 3600000, 7200000, 43200000, 86400000, 604800000, 2678400000, 31536000000, 1e12, -86400000]);
const durationUnits = ['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds', 'milliseconds', 'microseconds', 'nanoseconds'];
const durationOptions = () => {
  const options = {};
  if (chance(60)) options.style = odd(['long', 'short', 'narrow', 'digital']);
  for (const [i, unit] of durationUnits.entries()) {
    if (chance(12)) options[unit] = odd(i < 4 ? ['long', 'short', 'narrow'] : i < 7 ? ['long', 'short', 'narrow', 'numeric', '2-digit'] : ['long', 'short', 'narrow', 'numeric']);
    if (chance(8)) options[unit + 'Display'] = odd(['auto', 'always']);
  }
  if (chance(20)) options.fractionalDigits = pick([0, 1, 3, 6, 9, 10]);
  if (chance(10)) options.numberingSystem = pick(SYSTEMS);
  return options;
};
const duration = () => {
  const sign = chance(80) ? 1 : -1, value = {};
  for (const unit of durationUnits) if (chance(40)) value[unit] = sign * pick([0, 1, 2, 3, 5, 11, 12, 21, 59, 60, 100, 999, 1000, 1234567]);
  return chance(3) ? pick(['P1Y2M', 'PT1H30M', '-P1D', 'foo', {}, 1]) : value;
};

const LETTERS = ['a', 'A', 'b', 'B', 'c', 'z', 'Z', 'ä', 'Ä', 'a\u0308', 'ö', 'o', 'ø', 'å', 'aa', 'ß', 'ss', 'é', 'e', 'e\u0301', 'ñ', 'n', 'ch', 'll', 'ł', 'l', 'č', 'c', 'i', 'ı', 'İ', 'I', '1', '2', '10', '02', '２', '-', ' ', '_', '.', ',', "'", '$', '€', '中', '国', '一', '丁', 'あ', 'ア', 'ァ', 'ｱ', '가', '각', 'ᄀ', 'б', 'Б', 'ё', 'е', 'і', 'α', 'ά', 'Ω', 'א', 'ب', 'ا', 'آ', 'क', 'क्', 'ก', 'เก', 'ไ', '\u0000', '\u00ad', '\u200d', '😀', '👨‍👩‍👧', '\ud800', 'ﬁ', 'Ａ', 'æ', 'ae', 'đ', 'd', 'þ', 'ŋ', '½', '²'];
const phrase = (low, high) => Array.from({ length: between(low, high) }, () => pick(LETTERS)).join('');
const PASSAGES = ['Hello, world! How are you?', "I can't. Won't. 3.14 is pi, e.g. this.", 'Mr. Smith went to Washington. He arrived at 5 p.m. yesterday.', '안녕하세요 세계. 반가워요!', 'नमस्ते दुनिया। क्या हाल है?', '👨‍👩‍👧‍👦👍🏽🇫🇷🇩🇪e\u0301\r\n x', 'foo_bar baz-qux 1,234.56 $5.00', 'שלום עולם. מה שלומך?', 'مرحبا بالعالم. كيف حالك؟', 'a.b c.d. E.F. “Quote.” Next', '\ud83d\ud83d\ude00 \udc00'];

const show = (value) => {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'bigint') return value + 'n';
  if (Object.is(value, -0)) return '-0';
  if (Array.isArray(value)) return '[' + value.map(show).join(', ') + ']';
  if (typeof value === 'object' && value !== null) {
    if (typeof value.toJSON === 'function') return String(value.toJSON());
    return '{' + Object.keys(value).map((key) => key + ': ' + show(value[key])).join(', ') + '}';
  }
  return String(value);
};
const parts = (list) => list.map((part) => part.type + (part.unit ? '/' + part.unit : '') + (part.source ? '@' + part.source : '') + JSON.stringify(part.value)).join(' ');

const temporal = (options) => {
  const calendar = pick(['iso8601', 'iso8601', 'gregory', options.calendar ?? 'iso8601', 'japanese', 'hebrew']);
  const base = Temporal.Instant.fromEpochMilliseconds(Math.trunc(stamp()) || 0).toZonedDateTimeISO('UTC').withCalendar(calendar);
  const kind = pick(['toInstant', 'toPlainDate', 'toPlainDateTime', 'toPlainTime', 'toPlainYearMonth', 'toPlainMonthDay']);
  return kind === 'toPlainYearMonth' || kind === 'toPlainMonthDay' ? base.toPlainDate()[kind]() : base[kind]();
};

const CASES = {
  NumberFormat() {
    const list = locales('NumberFormat'), options = numberOptions(), values = [number(), number()];
    const service = () => new Intl.NumberFormat(list, options);
    return [[list, options], [
      ['format', values.slice(0, 1), () => service().format(values[0])],
      ['formatToParts', values.slice(0, 1), () => parts(service().formatToParts(values[0]))],
      ['formatRange', values, () => service().formatRange(...values)],
      ['formatRangeToParts', values, () => parts(service().formatRangeToParts(...values))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
      ['toLocaleString', values.slice(0, 1), () => values[0].toLocaleString(list, options)],
    ]];
  },
  DateTimeFormat() {
    const list = locales('DateTimeFormat'), options = dateOptions(), first = stamp(), dates = [new Date(first), new Date(near(first))];
    const service = () => new Intl.DateTimeFormat(list, options);
    return [[list, options], [
      ['format', dates.slice(0, 1), () => service().format(dates[0])],
      ['formatToParts', dates.slice(0, 1), () => parts(service().formatToParts(dates[0]))],
      ['formatRange', dates, () => service().formatRange(...dates)],
      ['formatRangeToParts', dates, () => parts(service().formatRangeToParts(...dates))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
      [pick(['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']), dates.slice(0, 1), function () { return dates[0][this](list, options); }],
    ]];
  },
  Temporal() {
    const list = locales('DateTimeFormat'), options = dateOptions();
    if (chance(50)) delete options.timeZone;
    const value = temporal(options);
    const service = () => new Intl.DateTimeFormat(list, options);
    return [[list, options, value.constructor.name], [
      ['format', [value], () => service().format(value)],
      ['formatToParts', [value], () => parts(service().formatToParts(value))],
      ['toLocaleString', [value], () => value.toLocaleString(list, options)],
    ]];
  },
  RelativeTimeFormat() {
    const list = locales('RelativeTimeFormat'), options = some(40, [['style', one(['long', 'short', 'narrow'])], ['numeric', one(['always', 'auto'])], ['numberingSystem', () => pick(SYSTEMS)]]);
    const values = [chance(50) ? pick([-2, -1, -0, 0, 1, 2, 3, 5, 11, 21]) : Number(number()), odd(['second', 'minute', 'hour', 'day', 'week', 'month', 'quarter', 'year', 'days', 'quarters'])];
    const service = () => new Intl.RelativeTimeFormat(list, options);
    return [[list, options], [
      ['format', values, () => service().format(...values)],
      ['formatToParts', values, () => parts(service().formatToParts(...values))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  PluralRules() {
    const list = locales('PluralRules'), options = { ...some(40, [['type', one(['cardinal', 'ordinal'])], ['notation', one(['standard', 'compact', 'scientific', 'engineering'])]]), ...chance(50) ? digits() : {} };
    const values = [Number(number()), Number(number())];
    const service = () => new Intl.PluralRules(list, options);
    return [[list, options], [
      ['select', values.slice(0, 1), () => service().select(values[0])],
      ['selectRange', values, () => service().selectRange(...values)],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  ListFormat() {
    const list = locales('ListFormat'), options = some(50, [['style', one(['long', 'short', 'narrow'])], ['type', one(['conjunction', 'disjunction', 'unit'])]]);
    const values = Array.from({ length: below(6) }, () => pick(['foo', 'bar', 'Italia', 'istoria', 'uva', 'hielo', 'oso', 'ocho', '8', '11', 'אבג', 'yo', '1', 'Übung', 'e', 'o', 'i']));
    const service = () => new Intl.ListFormat(list, options);
    return [[list, options], [
      ['format', [values], () => service().format(values)],
      ['formatToParts', [values], () => parts(service().formatToParts(values))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  DurationFormat() {
    const list = locales('DurationFormat'), options = durationOptions(), value = duration();
    const service = () => new Intl.DurationFormat(list, options);
    return [[list, options], [
      ['format', [value], () => service().format(value)],
      ['formatToParts', [value], () => parts(service().formatToParts(value))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  DisplayNames() {
    const list = locales('DisplayNames'), type = pick(['language', 'region', 'script', 'currency', 'calendar', 'dateTimeField']);
    const options = { type, ...some(35, [['style', one(['long', 'short', 'narrow'])], ['fallback', one(['code', 'none'])], ['languageDisplay', one(['dialect', 'standard'])]]) };
    const code = { language: () => chance(70) ? pick(LOCALES) : tag(), region: () => pick(['US', 'GB', 'us', '419', '001', '150', 'ZZ', 'HK', 'MO', 'PS', 'AQ', 'XK', 'EU', 'UN', 'AN', 'foo', letters(2, 2)]), script: () => pick(['Latn', 'Cyrl', 'Hans', 'Hant', 'Arab', 'Zzzz', 'jpan', 'Kore', 'Zsye', 'foo', 'Aran']), currency: () => pick(CURRENCIES), calendar: () => pick(CALENDARS), dateTimeField: () => pick(['era', 'year', 'quarter', 'month', 'weekOfYear', 'weekday', 'day', 'dayPeriod', 'hour', 'minute', 'second', 'timeZoneName', 'foo']) }[type]();
    const service = () => new Intl.DisplayNames(list, options);
    return [[list, options], [
      ['of', [code], () => service().of(code)],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  Collator() {
    const list = locales('Collator'), options = some(30, [['usage', one(['sort', 'search'])], ['sensitivity', one(['base', 'accent', 'case', 'variant'])], ['ignorePunctuation', () => pick([true, false])], ['numeric', () => pick([true, false])], ['caseFirst', one(['upper', 'lower', 'false'])], ['collation', () => pick(COLLATIONS)]]);
    const words = Array.from({ length: 8 }, () => phrase(1, 3)), pair = [phrase(1, 4), phrase(1, 4)];
    const service = () => new Intl.Collator(list, options);
    return [[list, options], [
      ['compare', pair, () => service().compare(...pair)],
      ['sort', words, () => [...words].sort(service().compare)],
      ['resolvedOptions', [], () => service().resolvedOptions()],
      ['localeCompare', pair, () => pair[0].localeCompare(pair[1], list, options)],
    ]];
  },
  Segmenter() {
    const list = locales('Segmenter'), options = some(80, [['granularity', one(['grapheme', 'word', 'sentence'])]]), text = chance(60) ? pick(PASSAGES) + (chance(30) ? pick(PASSAGES) : '') : phrase(1, 8), at = pick([0, 1, 2, 5, 8, -1, 100]);
    const service = () => new Intl.Segmenter(list, options);
    const piece = (found) => found && [found.index, found.segment, found.isWordLike];
    return [[list, options], [
      ['segment', [text], () => [...service().segment(text)].map((found) => found.segment + (found.isWordLike ? '+' : ''))],
      ['containing', [text, at], () => piece(service().segment(text).containing(at))],
      ['resolvedOptions', [], () => service().resolvedOptions()],
    ]];
  },
  Locale() {
    const name = tag(), options = some(12, [['language', () => pick(['en', 'de', 'zh', 'foo', 'x'])], ['script', () => pick(['Latn', 'hans', 'foo'])], ['region', () => pick(['US', '419', 'foo'])], ['variants', () => pick(['1996', 'fonipa', 'fonipa-1996', 'foo', ''])], ['calendar', () => pick(CALENDARS)], ['collation', () => pick(COLLATIONS)], ['hourCycle', one(['h11', 'h12', 'h23', 'h24'])], ['numberingSystem', () => pick(SYSTEMS)], ['caseFirst', one(['upper', 'lower', 'false'])], ['numeric', () => pick([true, false])], ['firstDayOfWeek', () => pick(['mon', 'sun', 1, 7, 0, 'foo', '3'])]]);
    const service = () => new Intl.Locale(name, options);
    const FIELDS = ['baseName', 'calendar', 'caseFirst', 'collation', 'firstDayOfWeek', 'hourCycle', 'language', 'numberingSystem', 'numeric', 'region', 'script', 'variants'];
    const METHODS = ['getCalendars', 'getCollations', 'getHourCycles', 'getNumberingSystems', 'getTextInfo', 'getTimeZones', 'getWeekInfo'];
    return [[name, options], [
      ['toString', [], () => service().toString()],
      ['maximize', [], () => service().maximize().toString()],
      ['minimize', [], () => service().minimize().toString()],
      ['fields', [], () => { const made = service(); return Object.fromEntries(FIELDS.map((field) => [field, made[field]])); }],
      ...METHODS.map((method) => [method, [], () => { const found = service()[method](); return /Hour|Number/.test(method) ? found[0] : found; }]),
      ['getCanonicalLocales', [], () => Intl.getCanonicalLocales(name)],
    ]];
  },
  supportedLocalesOf() {
    const names = Array.from({ length: 4 }, () => chance(70) ? locale('Collator') : tag());
    return [[names], SERVICES.slice(1).map((name) => [name, [], () => Intl[name].supportedLocalesOf(names)])];
  },
  casing() {
    const list = locales('NumberFormat'), text = phrase(1, 6) + pick(['', 'Σ', 'ς', 'İi̇', 'Ìį̃', 'ĳ', 'ŉ', 'ΐ', 'ﬃ']);
    return [[list], [
      ['toLocaleUpperCase', [text], () => text.toLocaleUpperCase(list)],
      ['toLocaleLowerCase', [text], () => text.toLocaleLowerCase(list)],
    ]];
  },
};

let round = 0;
if (SEED === 0) {
  const cldr = typeof process === 'object' ? process.versions.icu : typeof getICUOptions === 'function' ? getICUOptions().version : undefined;
  if (cldr) console.log('cldr ' + (parseInt(cldr) - 30));
  for (const name of SERVICES) for (const locale of LOCALES) {
    const options = name === 'DisplayNames' ? { type: 'region' } : {};
    if (new Intl[name](locale, options).resolvedOptions().locale === Intl.getCanonicalLocales(locale)[0]) console.log(`locale ${name} ${locale}`);
  }
  for (const kind of ['calendar', 'collation', 'currency', 'numberingSystem', 'timeZone', 'unit']) for (const value of Intl.supportedValuesOf(kind)) console.log(`value ${kind} ${value}`);
} else while (round < 600) {
  const kind = pick(Object.keys(CASES));
  const [setup, calls] = CASES[kind](), kept = state;
  for (const [name, values, action] of calls) {
    let result;
    try { result = show(action.call(name)); } catch (error) { result = 'throws ' + (error instanceof Error ? error.constructor.name : error); }
    console.log(`${round++} call ${kind}.${name} ${setup.map(show).join(' ')} (${values.map(show).join(', ')}) => ${result}`);
  }
  state = kept;
}
