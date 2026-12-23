set dotenv-load

export EDITOR := 'nvim'

cldr-version := '48.2'
icu4x-commit := '07265a337a116b88d09b9bd544141e398bbf962f'
octane-commit := '570ad1ccfe86e3eecba0636c8f932ac08edec517'
test262-commit := '3bdf15a6e251c469fea90cc613486b84272785a7'
tzdata-version := '2026f'
unicode-version := '17.0.0'

default:
  just --list

all: lint test

[group: 'dev']
build:
  blood build ichor.shell.main -o vendor/ichor

[group: 'test']
[positional-arguments]
benchmark *engines: build fetch-octane
  node bin/benchmark.mjs vendor/octane 3 0 'ichor=vendor/ichor run' "$@"

[group: 'check']
benchmark-check previous='HEAD~1': build fetch-octane
  -git worktree remove --force vendor/previous
  git worktree add --detach vendor/previous {{ previous }}
  cd vendor/previous && blood build ichor.shell.main -o ../ichor-previous
  git worktree remove --force vendor/previous
  node bin/benchmark.mjs vendor/octane 3 0.9 'previous=vendor/ichor-previous run' 'current=vendor/ichor run'

[group: 'test']
benchmark-engines runs='5': build fetch-octane
  ./bin/engines {{ runs }}

[group: 'check']
ci: lint test generate-check conformance estree

[group: 'test']
conformance: fetch-test262
  blood build ichor.test262.main -o vendor/ichor-test262
  ./vendor/ichor-test262 parse vendor/test262 /dev/null language built-ins annexB intl402 staging harness
  ./vendor/ichor-test262 run vendor/test262 test262/failures.txt language built-ins annexB intl402 staging harness

[group: 'test']
conformance-compiled: fetch-test262
  blood build ichor.test262.main -o vendor/ichor-test262
  ./vendor/ichor-test262 compiled vendor/test262 test262/failures.txt language built-ins annexB intl402 staging harness

[group: 'dev']
conformance-update: fetch-test262
  blood build ichor.test262.main -o vendor/ichor-test262
  -./vendor/ichor-test262 run vendor/test262 /dev/null language built-ins annexB intl402 staging harness > vendor/failures.txt
  sed -n 's/^\([^:]*\.js\): .*/\1/p' vendor/failures.txt > test262/failures.txt
  node bin/score.mjs vendor/failures.txt test262/score.json

[group: 'test']
estree: build fetch-packages
  node --stack-size=8000 bin/estree.mjs vendor/ichor \
    vendor/packages/node_modules/acorn/dist/acorn.mjs \
    vendor/packages/node_modules/@babel/standalone/babel.js \
    vendor/packages/node_modules/d3/dist/d3.js \
    vendor/packages/node_modules/jquery/dist/jquery.js \
    vendor/packages/node_modules/lodash/lodash.js \
    vendor/packages/node_modules/moment/moment.js \
    vendor/packages/node_modules/react-dom/cjs/react-dom-client.development.js \
    vendor/packages/node_modules/three/build/three.module.js \
    vendor/packages/node_modules/vue/dist/vue.global.js

[group: 'test']
fuzz start='1' count='1000':
  blood build ichor.fuzz.main -o vendor/ichor-fuzz
  ./vendor/ichor-fuzz run {{ start }} {{ count }}
  ./vendor/ichor-fuzz laws {{ start }} 50 fuzz/laws.js
  ./vendor/ichor-fuzz synthesized fuzz/synthesized.txt fuzz/assertions.js

[group: 'test']
[positional-arguments]
compare program='calls' start='1' count='100' *engines='v8=node':
  blood build ichor.shell.main -o vendor/ichor
  shift 3 && node bin/compare.mjs fuzz/{{ program }}.js {{ start }} {{ count }} 'ichor=./vendor/ichor run' "$@"

[group: 'dev']
fetch-packages:
  mkdir -p vendor/packages
  npm install --prefix vendor/packages --no-audit --no-fund --ignore-scripts --legacy-peer-deps \
    acorn@8.19.2 \
    react-dom@19.3.1 \
    lodash@4.18.1 \
    three@0.188.0 \
    vue@3.5.48 \
    jquery@4.1.0 \
    d3@7.9.2 \
    moment@2.31.0 \
    @babel/standalone@8.1.9

[group: 'dev']
fetch-calendars:
  mkdir -p vendor/calendars
  for file in east_asian_traditional/china_data east_asian_traditional/korea_data east_asian_traditional/qing_data hijri/ummalqura_data; do \
    curl --fail --silent --show-error --location \
      --output vendor/calendars/$(basename $file).rs \
      https://raw.githubusercontent.com/unicode-org/icu4x/{{ icu4x-commit }}/components/calendar/src/cal/$file.rs; \
  done

[group: 'dev']
fetch-locales:
  mkdir -p vendor/cldr
  npm install --prefix vendor/cldr --no-audit --no-fund --ignore-scripts \
    cldr-bcp47@{{ cldr-version }}.0 \
    cldr-cal-buddhist-full@{{ cldr-version }}.0 \
    cldr-cal-chinese-full@{{ cldr-version }}.0 \
    cldr-cal-coptic-full@{{ cldr-version }}.0 \
    cldr-cal-dangi-full@{{ cldr-version }}.0 \
    cldr-cal-ethiopic-full@{{ cldr-version }}.0 \
    cldr-cal-hebrew-full@{{ cldr-version }}.0 \
    cldr-cal-indian-full@{{ cldr-version }}.0 \
    cldr-cal-islamic-full@{{ cldr-version }}.0 \
    cldr-cal-japanese-full@{{ cldr-version }}.0 \
    cldr-cal-persian-full@{{ cldr-version }}.0 \
    cldr-cal-roc-full@{{ cldr-version }}.0 \
    cldr-core@{{ cldr-version }}.0 \
    cldr-dates-full@{{ cldr-version }}.0 \
    cldr-localenames-full@{{ cldr-version }}.0 \
    cldr-misc-full@{{ cldr-version }}.0 \
    cldr-numbers-full@{{ cldr-version }}.0 \
    cldr-units-full@{{ cldr-version }}.0
  curl --fail --silent --show-error --location \
    --output vendor/cldr/common.zip \
    https://unicode.org/Public/cldr/{{ cldr-version }}/cldr-common-{{ cldr-version }}.zip
  unzip -q -o vendor/cldr/common.zip 'common/collation/*' 'common/main/*' common/uca/FractionalUCA.txt -d vendor/cldr

[group: 'dev']
fetch-octane:
  mkdir -p vendor/octane
  git -C vendor/octane init --quiet
  git -C vendor/octane fetch --quiet --depth 1 https://github.com/chromium/octane.git {{ octane-commit }}
  git -C vendor/octane checkout --quiet {{ octane-commit }}

[group: 'dev']
fetch-segments:
  mkdir -p vendor/segments
  for file in auxiliary/GraphemeBreakProperty auxiliary/SentenceBreakProperty auxiliary/WordBreakProperty DerivedCoreProperties emoji/emoji-data Scripts; do \
    curl --fail --silent --show-error --location \
      --output vendor/segments/$(basename $file).txt \
      https://www.unicode.org/Public/{{ unicode-version }}/ucd/$file.txt; \
  done

[group: 'dev']
fetch-test262:
  mkdir -p vendor/test262
  git -C vendor/test262 init --quiet
  git -C vendor/test262 config core.autocrlf false
  git -C vendor/test262 fetch --quiet --depth 1 https://github.com/tc39/test262.git {{ test262-commit }}
  git -C vendor/test262 checkout --quiet {{ test262-commit }}

[group: 'dev']
fetch-zones:
  mkdir -p vendor/zones
  for part in code data; do \
    curl --fail --silent --show-error --location \
      --output vendor/zones.tar.gz \
      https://data.iana.org/time-zones/releases/tz${part}{{ tzdata-version }}.tar.gz; \
    tar -xzf vendor/zones.tar.gz -C vendor/zones; \
  done
  make -C vendor/zones zic

[group: 'dev']
generate: fetch-calendars fetch-locales fetch-segments fetch-test262 fetch-zones
  node bin/locales.mjs vendor/cldr/node_modules vendor/cldr/common vendor/zones locales/src
  node bin/calendars.mjs vendor/calendars engine/src/calendar_tables.blood
  node bin/zones.mjs vendor/zones engine/src/zone_tables.blood
  node bin/properties.mjs vendor/test262 syntax/src/regex_properties.blood engine/src/property_tables.blood
  node bin/segments.mjs vendor/segments engine/src/segment_tables.blood
  node bin/characters.mjs engine/src/character_tables.blood
  node bin/unicode.mjs syntax/src/unicode_tables.blood

[group: 'check']
generate-check: generate
  git diff --exit-code -- syntax/src locales/src engine/src/calendar_tables.blood engine/src/property_tables.blood engine/src/segment_tables.blood engine/src/character_tables.blood engine/src/zone_tables.blood

[group: 'check']
lint:
  blood lint

[group: 'release']
package target:
  ./bin/package {{ target }}

[group: 'release']
publish:
  #!/usr/bin/env bash
  set -euo pipefail
  version=$(sed -n 's/^  version: "\(.*\)"$/\1/p' shell/package.blood)
  test "$(git branch --show-current)" = master
  test -z "$(git status --porcelain)"
  git fetch origin master
  test "$(git rev-parse HEAD)" = "$(git rev-parse origin/master)"
  grep -q "^## \[$version\]" CHANGELOG.md
  git tag -a "$version" -m "Release $version"
  git push origin "$version"

[group: 'test']
stress *paths='language built-ins annexB intl402 staging harness': fetch-test262
  blood build ichor.test262.main -o vendor/ichor-test262
  ./vendor/ichor-test262 stress vendor/test262 test262/failures.txt {{ paths }}

[group: 'test']
test:
  blood test

[group: 'dev']
wasm $BLOOD_WASM_LD=(justfile_directory() / 'bin/wasm-ld'):
  blood build ichor-wasm --target wasm32-unknown-unknown --emit cdylib --opt s -o www/public/ichor.wasm

[group: 'dev']
web: wasm
  cd www && bun install && bun run dev
