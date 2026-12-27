import { useEffect } from 'react';

import { Article } from '../components/article';
import { Contents } from '../components/contents';
import { Layout } from '../components/layout';
import { DOCS } from '../lib/pages';
import { follow, useRoute } from '../lib/route';

export function DocsPage() {
  const route = useRoute();
  const page = DOCS.pages.find(({ slug }) => slug === route);

  useEffect(() => {
    document.title = `${page?.title ?? DOCS.title} · ichor`;
  }, [page]);

  return (
    <div onClick={follow}>
      <Layout page='docs/'>
        {page ? <Article docs={DOCS} page={page} /> : <Contents docs={DOCS} />}
      </Layout>
    </div>
  );
}
