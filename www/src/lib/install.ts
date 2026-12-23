export type Method = { name: string; commands: string[]; note: string };

const BLOOD = '0.0.19';

export const INSTALL: Method[] = [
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
    note: 'The first command installs Blood, the language Ichor is written in. CI builds Ichor on Linux and macOS.',
  },
];
