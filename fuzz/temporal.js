'use strict';

let state = SEED | 0;

const print = console.log;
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

const { Instant, PlainDate, PlainDateTime, PlainMonthDay, PlainTime, PlainYearMonth, ZonedDateTime, Duration } = Temporal;

const units = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second', 'millisecond', 'microsecond', 'nanosecond'];
const modes = ['ceil', 'floor', 'expand', 'trunc', 'halfCeil', 'halfFloor', 'halfExpand', 'halfTrunc', 'halfEven'];
const zones = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Australia/Lord_Howe', 'Pacific/Apia', 'America/Sao_Paulo', 'Africa/Casablanca', 'Europe/Dublin', 'Asia/Tehran', 'America/St_Johns', 'Pacific/Chatham', '+05:30', '-08:00', '+00:01'];
const calendars = ['iso8601', 'gregory', 'hebrew', 'japanese', 'buddhist', 'roc', 'coptic', 'ethiopic', 'ethioaa', 'indian', 'persian', 'islamic-civil', 'islamic-tbla', 'islamic-umalqura'];

const year = () => chance(80) ? between(1900, 2100) : pick([1, 0, -1, 1582, 1752, 1969, 1970, 9999, 10000, -271821, 275760, 4, 100, 400]);
const calendar = () => chance(60) ? 'iso8601' : pick(calendars);
const instantText = () => {
  const seconds = chance(80) ? between(-2208988800, 2147483647 + 2208988800) - 2208988800 : pick([0, -1, 8640000000000, -8640000000000, 951782400, 1710054000, 1730613600]);
  return BigInt(seconds) * 1000000000n + BigInt(chance(50) ? below(1000000000) : 0);
};
const lunar = () => new PlainDate(between(1930, 2070), between(1, 12), between(1, 28), pick(['chinese', 'dangi']));
const date = () => new PlainDate(year(), between(1, 12), chance(70) ? between(1, 28) : between(29, 31), calendar());
const time = () => chance(30) ? new PlainTime() : new PlainTime(below(24), below(60), below(60), below(1000), below(1000), below(1000));
const dateTime = () => new PlainDateTime(year(), between(1, 12), between(1, 28), below(24), below(60), below(60), below(1000), below(1000), below(1000), calendar());
const yearMonth = () => date().toPlainYearMonth();
const monthDay = () => date().toPlainMonthDay();
const instant = () => new Instant(instantText());
const zoned = () => new ZonedDateTime(instantText(), pick(zones), calendar());
const amount = (unit) => chance(50) ? 0 : pick([1, 2, 3, 11, 12, 13, 24, 29, 30, 31, 59, 60, 61, 100, 366, 999, 1000, below(100000)].slice(0, unit < 2 ? 14 : 18));
const duration = () => {
  const sign = chance(50) ? 1 : -1;
  return new Duration(...units.map((unit, i) => sign * amount(i) || 0));
};
const shortDuration = () => new Duration(...units.map((unit, i) => i < 4 && chance(70) ? 0 : amount(i)));

const overflow = () => chance(60) ? undefined : { overflow: pick(['constrain', 'reject']) };
const relative = () => chance(50) ? date().withCalendar('iso8601') : chance(50) ? zoned().withCalendar('iso8601') : dateTime();
const rounding = (extra = {}) => {
  const options = { ...extra };
  if (chance(70)) options.smallestUnit = pick(units) + (chance(20) ? 's' : '');
  if (chance(50)) options.largestUnit = pick([...units, 'auto']);
  if (chance(30)) options.roundingIncrement = pick([1, 2, 3, 5, 10, 15, 30, 100, 500, 7, 12]);
  if (chance(60)) options.roundingMode = pick(modes);
  return options;
};
const precision = () => {
  const options = {};
  if (chance(40)) options.smallestUnit = pick(units.slice(4));
  if (chance(40)) options.fractionalSecondDigits = pick(['auto', 0, 1, 3, 6, 9]);
  if (chance(50)) options.roundingMode = pick(modes);
  if (chance(40)) options.calendarName = pick(['auto', 'always', 'never', 'critical']);
  return options;
};
const zonedPrecision = () => ({ ...precision(), ...chance(40) ? { timeZoneName: pick(['auto', 'never', 'critical']) } : {}, ...chance(40) ? { offset: pick(['auto', 'never']) } : {} });
const placement = () => ({ ...overflow(), ...chance(60) ? { disambiguation: pick(['compatible', 'earlier', 'later', 'reject']) } : {}, ...chance(60) ? { offset: pick(['use', 'ignore', 'prefer', 'reject']) } : {} });
const dateFields = () => {
  const fields = {};
  if (chance(60)) fields.year = year();
  if (chance(60)) fields.month = between(1, 13);
  if (chance(15)) fields.monthCode = 'M' + String(between(1, 13)).padStart(2, '0') + (chance(20) ? 'L' : '');
  if (chance(60)) fields.day = between(1, 31);
  return fields;
};
const timeFields = () => Object.fromEntries(units.slice(4).filter(() => chance(40)).map((unit) => [unit, below(unit === 'hour' ? 25 : unit === 'minute' || unit === 'second' ? 61 : 1000)]));
const pad = (number, width = 2) => String(number).padStart(width, '0');
const text = () => {
  const day = pick([`${pad(between(1900, 2100), 4)}-${pad(between(1, 13))}-${pad(between(1, 31))}`, `${between(1900, 2100)}${pad(between(1, 12))}${pad(between(1, 28))}`, '+002024-02-29', '-000001-01-01', '-000000-01-01', '2024-02-30', '--02-29', '2024-05', '05-17']);
  const clock = pick(['', '', 'T' + pad(below(24)) + ':' + pad(below(60)), 'T' + pad(below(25)) + ':' + pad(below(61)) + ':' + pad(below(61)) + '.' + below(1000000000), ' 235960', 't12', 'T24:00', 'T12:30:45,123456789', 'T1230:45']);
  const offset = pick(['', '', '', 'Z', '+05:30', '-08:00', '+0530', '+05:30:15', '-00:00', '+24:00', '+01:00:00.000000001']);
  const zone = pick(['', '', '[UTC]', '[America/New_York]', '[!Europe/London]', '[+05:30]', '[europe/dublin]', '[foo]', '[+05:30:15]']);
  const suffix = pick(['', '', '', '[u-ca=gregory]', '[!u-ca=hebrew]', '[u-ca=iso8601][u-ca=gregory]', '[!foo=bar]', '[foo=bar]', '[u-ca=foo]']);
  return day + clock + offset + zone + suffix;
};
const durationText = () => pick(['', '-', '+', '\u2212']) + 'P' + pick(['', below(20) + 'Y', below(20) + 'M', below(20) + 'W' + below(9) + 'D', '1Y2M3W4D', below(400) + 'D']) + pick(['', 'T' + below(100) + 'H', 'T1.5H', 'T' + below(100) + 'M' + below(100) + '.' + below(1000000000) + 'S', 'T0.0000000001S', 'T1H1.5M', 'T', 'T1.5H30M']);

const reader = { fields: (value) => ['era', 'eraYear', 'year', 'month', 'monthCode', 'day', 'dayOfWeek', 'dayOfYear', 'weekOfYear', 'yearOfWeek', 'daysInWeek', 'daysInMonth', 'daysInYear', 'monthsInYear', 'inLeapYear', 'hoursInDay', 'offset'].map((key) => value[key]).join() };

const types = { Instant: [Instant, instant], PlainDate: [PlainDate, date], PlainDateTime: [PlainDateTime, dateTime], PlainMonthDay: [PlainMonthDay, monthDay], PlainTime: [PlainTime, time], PlainYearMonth: [PlainYearMonth, yearMonth], ZonedDateTime: [ZonedDateTime, zoned], Duration: [Duration, duration] };
const operations = {};
const add = (name, make) => { operations[name] = make; };

for (const [name, [type, make]] of Object.entries(types)) {
  add(`${name}.from text`, () => [type, 'from', [name === 'Duration' ? durationText() : text(), overflow()]]);
  add(`${name}.compare`, () => 'compare' in type ? [type, 'compare', [make(), make(), ...name === 'Duration' ? [{ relativeTo: relative() }] : []]] : null);
  if (name === 'Duration') continue;
  add(`${name} equals`, () => [make(), 'equals', [make()]]);
  add(`${name} toString`, () => [make(), 'toString', [name === 'ZonedDateTime' ? zonedPrecision() : precision()]]);
  if (name === 'PlainMonthDay') continue;
  for (const method of ['add', 'subtract']) add(`${name} ${method}`, () => [make(), method, [chance(50) ? duration() : shortDuration(), overflow()]]);
  for (const method of ['until', 'since']) add(`${name} ${method}`, () => {
    const one = make(), two = make();
    return [one, method, [one.calendarId && one.calendarId !== two.calendarId ? two.withCalendar?.(one.calendarId) ?? two : two, rounding()]];
  });
  if (['Instant', 'PlainDateTime', 'PlainTime', 'ZonedDateTime'].includes(name)) add(`${name} round`, () => [make(), 'round', [rounding()]]);
}
for (const [name, make] of Object.entries({ PlainDate: date, PlainDateTime: dateTime, PlainYearMonth: yearMonth, PlainMonthDay: monthDay })) add(`${name} with`, () => [make(), 'with', [{ ...dateFields(), ...name === 'PlainDateTime' ? timeFields() : {} }, overflow()]]);
add('ZonedDateTime with', () => [zoned(), 'with', [{ ...dateFields(), ...timeFields() }, placement()]]);
add('PlainTime with', () => [time(), 'with', [timeFields(), overflow()]]);
for (const [name, type] of Object.entries({ PlainDate, PlainDateTime, PlainYearMonth, PlainMonthDay })) add(`${name}.from fields`, () => [type, 'from', [{ ...dateFields(), ...timeFields(), calendar: calendar() }, overflow()]]);
add('ZonedDateTime.from fields', () => [ZonedDateTime, 'from', [{ ...dateFields(), ...timeFields(), timeZone: pick(zones), ...chance(30) ? { offset: pick(['+05:30', '-04:00', '+00:00']) } : {}, calendar: calendar() }, placement()]]);
add('ZonedDateTime.from options', () => [ZonedDateTime, 'from', [text(), placement()]]);
for (const method of ['add', 'subtract']) add(`Duration ${method}`, () => [duration(), method, [shortDuration()]]);
add('Duration round', () => [duration(), 'round', [rounding(chance(80) ? { relativeTo: relative() } : {})]]);
add('Duration total', () => [duration(), 'total', [{ unit: pick(units), ...chance(80) ? { relativeTo: relative() } : {} }]]);
add('Duration toString', () => [duration(), 'toString', [precision()]]);
add('Duration with', () => [duration(), 'with', [Object.fromEntries(units.filter(() => chance(20)).map((unit, i) => [unit + 's', amount(i)]))]]);
add('PlainDate toZonedDateTime', () => [date(), 'toZonedDateTime', [{ timeZone: pick(zones), plainTime: time() }]]);
add('PlainDate toPlainYearMonth', () => [date(), 'toPlainYearMonth', []]);
add('PlainDate toPlainMonthDay', () => [date(), 'toPlainMonthDay', []]);
add('PlainDateTime toZonedDateTime', () => [dateTime(), 'toZonedDateTime', [pick(zones), placement()]]);
add('PlainYearMonth toPlainDate', () => [yearMonth(), 'toPlainDate', [{ day: between(1, 31) }]]);
add('PlainMonthDay toPlainDate', () => [monthDay(), 'toPlainDate', [{ year: year() }]]);
add('ZonedDateTime startOfDay', () => [zoned(), 'startOfDay', []]);
add('ZonedDateTime getTimeZoneTransition', () => [zoned(), 'getTimeZoneTransition', [pick(['next', 'previous'])]]);
add('ZonedDateTime withTimeZone', () => [zoned(), 'withTimeZone', [pick(zones)]]);
add('ZonedDateTime withPlainTime', () => [zoned(), 'withPlainTime', [time()]]);
add('Instant toZonedDateTimeISO', () => [instant(), 'toZonedDateTimeISO', [pick(zones)]]);
for (const [name, make] of Object.entries({ PlainDate: date, PlainDateTime: dateTime, ZonedDateTime: zoned, PlainYearMonth: yearMonth })) {
  add(`${name} fields`, () => [reader, 'fields', [make()]]);
}

const near = () => new Duration(...[between(0, 20), between(0, 30), between(0, 9), between(0, 90)].map((count) => chance(40) ? count : 0));
for (const method of ['add', 'subtract']) add(`lunar ${method}`, () => [lunar(), method, [near(), overflow()]]);
for (const method of ['until', 'since']) add(`lunar ${method}`, () => { const one = lunar(); return [one, method, [lunar().withCalendar(one.calendarId), rounding()]]; });
add('lunar fields', () => [reader, 'fields', [lunar()]]);
add('lunar toPlainMonthDay', () => [lunar(), 'toPlainMonthDay', []]);
add('lunar toPlainYearMonth', () => [lunar(), 'toPlainYearMonth', []]);
add('lunar with', () => [lunar(), 'with', [{ ...chance(50) ? { year: between(1930, 2070) } : {}, ...chance(50) ? { monthCode: 'M' + pad(between(1, 12)) + (chance(30) ? 'L' : '') } : {}, ...chance(50) ? { day: between(1, 31) } : {} }, overflow()]]);
add('lunar.from fields', () => [PlainDate, 'from', [{ year: between(1930, 2070), ...chance(50) ? { monthCode: 'M' + pad(between(1, 12)) + (chance(30) ? 'L' : '') } : { month: between(1, 13) }, day: between(1, 31), calendar: pick(['chinese', 'dangi']) }, overflow()]]);

const names = Object.keys(operations);
if (state === 0) for (const name of names) print(name);
const chosen = typeof PATHS === 'string' ? PATHS.split('\n').filter((name) => name in operations) : names;

const show = (value) => {
  if (value === null || value === undefined || typeof value !== 'object' && typeof value !== 'function') return typeof value === 'string' ? value : Object.is(value, -0) ? '-0' : String(value);
  if (typeof value === 'function') return value.name;
  if (value.fields) return 'fields';
  if (Object.prototype.toString.call(value).startsWith('[object Temporal')) return String(value);
  return `{${Object.entries(value).map(([key, field]) => `${key}: ${show(field)}`).join(', ')}}`;
};

for (let round = 0; round < (state === 0 ? 0 : 700); round++) {
  const before = state, name = pick(chosen);
  let line;
  try {
    const made = operations[name]();
    if (made) {
      const [target, method, values] = made;
      let result;
      try { result = show(target[method](...values)); } catch (error) { result = `throws ${error.name}`; }
      line = `${show(target)}.${method}(${values.map(show).join('; ')}) => ${result}`;
    }
  } catch (error) { line = `building => throws ${error.name}`; }
  state = before;
  word();
  if (line) print(round, 'call', name.replaceAll(' ', '_'), line);
}
