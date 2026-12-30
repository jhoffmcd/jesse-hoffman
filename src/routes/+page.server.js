import { readCms } from '#lib/server/cms.js';

export async function load() {
  const [page, list] = await Promise.all([
    readCms('pages', 'about'),
    readCms('list', 'xCou9JoiYzKkYRrFtLIiB'),
  ]);
  const { pageHeading, body, gallery = [] } = page.fields;
  return { pageHeading, body, gallery, listItems: list.fields.listItems || [] };
}
