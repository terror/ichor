const { readFileSync } = require('node:fs')
const { argv } = require('node:process')
const { runInThisContext } = require('node:vm')

runInThisContext(readFileSync(argv[2], 'utf8'), { filename: argv[2] })
