export type Method = { name: string; commands: string[]; note: string };

const BLOOD = '0.0.19';
const VERSION = '0.2.0';

const unpack = (target: string): string[] => [
  `curl -fsSL https://github.com/terror/ichor/releases/download/${VERSION}/ichor-${VERSION}-${target}.tar.gz | tar -xz`,
  `./ichor-${VERSION}-${target}/ichor program.js`,
];

export const INSTALL: Method[] = [
  {
    name: 'macOS',
    commands: unpack('aarch64-apple-darwin'),
    note: 'For Macs with Apple silicon. One file, about 9 MB, with nothing else to install.',
  },
  {
    name: 'Linux',
    commands: unpack('$(uname -m)-unknown-linux-gnu'),
    note: 'For ARM64 and x86-64, with glibc 2.35 or newer. x86-64 needs AVX2.',
  },
  {
    name: 'Homebrew',
    commands: ['brew install terror/tap/ichor', 'ichor program.js'],
    note: 'For Macs with Apple silicon, and for Linux.',
  },
  {
    name: 'Windows',
    commands: [
      `curl.exe -fsSLO https://github.com/terror/ichor/releases/download/${VERSION}/ichor-${VERSION}-x86_64-pc-windows-msvc.zip`,
      `tar.exe -xf ichor-${VERSION}-x86_64-pc-windows-msvc.zip`,
      `.\\ichor-${VERSION}-x86_64-pc-windows-msvc\\ichor.exe program.js`,
    ],
    note: 'For x86-64 processors with AVX2.',
  },
  {
    name: 'From source',
    commands: [
      `curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/v${BLOOD}/tools/install/install.sh | sh -s -- --version ${BLOOD}`,
      'export PATH="$HOME/.blood/bin:$PATH"',
      'git clone https://github.com/terror/ichor',
      'cd ichor',
      'blood build ichor.shell.main -o ichor',
      './ichor run program.js',
    ],
    note: 'The first command installs Blood, the language Ichor is written in. CI builds Ichor on Linux and macOS, and links it on Windows.',
  },
];
