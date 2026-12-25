const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const dir = process.argv[2];
const dist = path.join(dir, 'dist');
const res = { exists: fs.existsSync(dist), files: [], totalBytes: 0, totalGzip: 0 };
if (res.exists) {
  function walk(d) {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else {
        const buf = fs.readFileSync(p);
        res.files.push({ rel: path.relative(dist, p).replace(/\\/g, '/'), size: buf.length, gzip: zlib.gzipSync(buf).length });
        res.totalBytes += buf.length;
      }
    }
  }
  walk(dist);
  res.totalGzip = res.files.reduce((a, f) => a + f.gzip, 0);
  const manifestPath = path.join(dist, '.vite', 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    res.manifestEntries = Object.keys(m).length;
    const entryKey = Object.keys(m).find(k => m[k].isEntry) || Object.keys(m)[0];
    const entry = m[entryKey];
    const entryFiles = new Set(entry ? [entry.file, ...(entry.css || [])] : []);
    res.entryRawBytes = res.files.filter(f => entryFiles.has(f.rel)).reduce((a, f) => a + f.size, 0);
    res.entryGzipBytes = res.files.filter(f => entryFiles.has(f.rel)).reduce((a, f) => a + f.gzip, 0);
    res.dynamicChunkCount = Object.values(m).filter(v => v.isDynamicEntry).length;
    const dynFiles = new Set(Object.values(m).filter(v => v.isDynamicEntry).map(v => v.file));
    res.dynamicGzipBytes = res.files.filter(f => dynFiles.has(f.rel)).reduce((a, f) => a + f.gzip, 0);
  }
  const htmlPath = path.join(dist, 'index.html');
  if (fs.existsSync(htmlPath)) {
    const html = fs.readFileSync(htmlPath, 'utf8');
    res.htmlExternalRefs = (html.match(/(?:src|href)=["']https?:\/\/[^"']+/gi) || []);
  }
  // jsdom leakage check in emitted JS
  res.jsdomInBundle = res.files.some(f => f.rel.endsWith('.js') && fs.readFileSync(path.join(dist, f.rel), 'utf8').includes('JSDOM'));
}
console.log(JSON.stringify(res, null, 2));
