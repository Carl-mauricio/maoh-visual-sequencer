import { readFile, writeFile } from 'node:fs/promises'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/inter',
  'mediabunny',
  '@mediabunny/aac-encoder',
]
const notices = []
for (const name of packages) {
  const pkg = JSON.parse(await readFile('node_modules/' + name + '/package.json', 'utf8'))
  notices.push(
    name + ' ' + pkg.version,
    'Source package https://registry.npmjs.org/' +
      name +
      '/-/' +
      name.split('/').at(-1) +
      '-' +
      pkg.version +
      '.tgz',
    await readFile('node_modules/' + name + '/LICENSE', 'utf8'),
  )
}
const aac = 'node_modules/@mediabunny/aac-encoder/'
notices.push(
  'The local AAC fallback uses the FFmpeg AAC encoder under LGPL 2.1 or later.',
  'Source revision and instructions for rebuilding or replacing the encoder follow.',
  await readFile(aac + 'licenses/ffmpeg/COPYING.LGPLv2.1', 'utf8'),
  await readFile(aac + 'README.md', 'utf8'),
)
await writeFile('dist/THIRD_PARTY.txt', notices.join('\n\n'))
