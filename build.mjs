import { copyFile, mkdir, readdir } from 'node:fs/promises';

async function copyDirectory(source, output) {
  await mkdir(output, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });
  await Promise.all(entries.map(entry => {
    const original = `${source}/${entry.name}`;
    const destination = `${output}/${entry.name}`;
    return entry.isDirectory() ? copyDirectory(original, destination) : copyFile(original, destination);
  }));
}

await Promise.all([
  copyDirectory('src', 'dist/src'), copyDirectory('assets', 'dist/assets')
]);
await Promise.all(['index.html', 'styles.css'].map(file => copyFile(file, `dist/${file}`)));
console.log('Static site built in dist/');
