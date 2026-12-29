// Bundles the web app into one file: docs/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (p, e) => readFileSync(new URL(p, root), e);
const bundle = async (entry, define = {}) => (await build({ entryPoints: [new URL(entry, root).pathname.replace(/^\/([A-Z]:)/i, '$1')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', define })).outputFiles[0].text;
const data = (p, type) => `data:${type};base64,${read(p).toString('base64')}`;
const worker = await bundle('web/worker.js');
const app = await bundle('web/app.js', {
  __WORKER__: JSON.stringify(worker),
  __SAMPLES__: JSON.stringify({ tennyson: data('samples/tennyson.jpg', 'image/jpeg'), chelsea: data('samples/chelsea.jpg', 'image/jpeg') }),
});
const css = read('web/style.css', 'utf8').replace(/url\(([\w-]+\.woff2)\)/g, (_, f) => `url(${data('web/fonts/' + f, 'font/woff2')})`);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const faq = JSON.parse(read('web/faq.json', 'utf8')), site = 'https://aijacob.github.io/facevalue/', { version } = JSON.parse(read('package.json', 'utf8'));
const person = { '@type': 'Person', name: 'Athul Iyju Jacob', url: 'https://athuliyjujacob.com', sameAs: ['https://github.com/aijacob'] };
const graph = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebApplication', '@id': site + '#app', name: 'facevalue', url: site, image: site + 'social.png', applicationCategory: 'DesignApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', softwareVersion: version, isAccessibleForFree: true, license: 'https://www.apache.org/licenses/LICENSE-2.0', author: person, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: 'Free banknote portrait generator that turns any photo into an engraved vector portrait on a fictional note, in the browser.',
    featureList: ['Photo to engraving as SVG or PNG', 'Six original banknote designs', 'Ten ink colours', 'Guilloche ornament generated from a name', 'Works without uploading the photo', 'GitHub profile notes'] },
  { '@type': 'SoftwareSourceCode', name: 'facevalue', codeRepository: 'https://github.com/aijacob/facevalue', programmingLanguage: 'JavaScript', license: 'https://www.apache.org/licenses/LICENSE-2.0', author: person, targetProduct: { '@id': site + '#app' } },
  { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
] };
writeFileSync(new URL('docs/llms.txt', root), `# facevalue\n\n> Free, open source banknote portrait generator by Athul Iyju Jacob. It turns any photo into an engraved vector portrait on a fictional banknote, in the browser or from the command line.\n\n- [Web app](${site})\n- [Source code and documentation](https://github.com/aijacob/facevalue)\n- [Author](https://athuliyjujacob.com)\n\n## Questions\n\n${faq.map(([q, a]) => `### ${q}\n\n${a}\n`).join('\n')}`);
const html = read('web/index.html', 'utf8').replace('/*DATA*/', () => JSON.stringify(graph).replace(/</g, '\\u003c')).replace('<!--FAQ-->', () => faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')).replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => app.replace(/<\/script/gi, '<\\/script'));
writeFileSync(new URL('docs/index.html', root), html);
console.log(`docs/index.html ${Math.round(html.length / 1024)} KB`);
