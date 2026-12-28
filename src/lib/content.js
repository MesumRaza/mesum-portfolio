import matter from 'gray-matter';
import { marked } from 'marked';

// Every markdown file under src/content/<collection>/ is loaded at build time.
// Adding, reordering or editing items is done from the CMS (app.pagescms.org)
// or by editing the file directly — no code changes needed.
const files = import.meta.glob('../content/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

marked.setOptions({ gfm: true, breaks: false });

/** Return every entry of a collection, sorted by its `order` field. */
export function collection(name) {
  return Object.entries(files)
    .filter(([path]) => path.includes(`/content/${name}/`))
    .map(([path, raw]) => {
      const { data, content } = matter(raw);
      return {
        ...data,
        slug: path.split('/').pop().replace(/\.md$/, ''),
        html: marked.parse(content.trim()),
      };
    })
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}
