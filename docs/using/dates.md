# Dates and languages

## Time zones

Dates use the time zone of the system. Set `TZ` to use another.

```sh
TZ=Asia/Tokyo ichor clock.js
```

An unknown name gives you UTC. On Windows, only `TZ` gives you a zone with daylight saving time. Without it, Ichor uses a fixed offset.

The time zone rules are inside Ichor, so any zone works on any machine. `Temporal` converts between them.

```js
const start = Temporal.ZonedDateTime.from(
  '2026-03-27T17:00[America/New_York]',
);

for (const zone of ['Europe/Paris', 'Asia/Tokyo']) {
  console.log(zone, start.withTimeZone(zone).toPlainDateTime().toString());
}

const landed = start.add({ hours: 40 });

console.log(landed.toString());
console.log(landed.withTimeZone('Europe/Paris').toString());
```

```output
Europe/Paris 2026-03-27T22:00:00
Asia/Tokyo 2026-03-28T06:00:00
2026-03-29T09:00:00-04:00[America/New_York]
2026-03-29T15:00:00+02:00[Europe/Paris]
```

Paris changes its clocks in between, so it goes from five hours ahead to six.

## Calendar arithmetic

```js
const born = Temporal.PlainDate.from('1990-08-31');
const today = Temporal.PlainDate.from('2026-12-26');

console.log(born.until(today, { largestUnit: 'years' }).toString());
console.log(born.add({ months: 6 }).toString());
console.log(today.withCalendar('hebrew').toLocaleString('en-u-ca-hebrew'));
```

```output
P36Y3M26D
1991-02-28
16 Tevet 5787
```

## Languages

`Intl` is complete. The binary carries locale data from [CLDR](https://cldr.unicode.org), so formatting doesn't depend on what the system has installed.

```js,file
const price = 1234567.891;

for (const locale of ['en', 'de', 'hi', 'ar']) {
  const day = new Date(0).toLocaleDateString(locale, {
    dateStyle: 'full',
    timeZone: 'UTC',
  });

  console.log(locale, price.toLocaleString(locale), day);
}
```

```text
en 1,234,567.891 Thursday, January 1, 1970
de 1.234.567,891 Donnerstag, 1. Januar 1970
hi 12,34,567.891 गुरुवार, 1 जनवरी 1970
ar 1,234,567.891 الخميس، 1 يناير 1970
```

The default is always `en-US`. Ichor doesn't read `LANG`, so name a locale when you want another.

The playground has only English, to keep its download small. There, every locale formats as English.

```js
const list = new Intl.ListFormat('en', { type: 'disjunction' });
const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const words = new Intl.Segmenter('en', { granularity: 'word' });

console.log(list.format(['tea', 'coffee', 'milk']));
console.log(ago.format(-1, 'day'));
console.log([...words.segment("Don't panic.")].filter((s) => s.isWordLike).length);
```

```output
tea, coffee, or milk
yesterday
2
```
