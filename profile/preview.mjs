import fs from 'node:fs';
const md = fs.readFileSync('README.md','utf8');
const page = mode => `<div style="width:896px;margin:auto;padding:16px;background:${mode==='dark'?'#0d1117':'#fff'}">${md.replace(/<source[^>]*>/g,'').replace(/-light\.svg/g,`-${mode}.svg`)}</div>`;
fs.writeFileSync('preview.html', `<!doctype html><meta charset="utf-8"><title>Preview</title>${page('dark')}${page('light')}`);
console.log('Open preview.html in your browser');
