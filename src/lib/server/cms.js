import { error } from '@sveltejs/kit';
import contentful from 'contentful';
const { createClient } = contentful;
import { richTextFromMarkdown } from '@contentful/rich-text-from-markdown';
import { entryQuery, sortedProjects } from '../cms-contract.js';

export async function readCms(kind, id) {
  const query = entryQuery(kind, id);
  if (kind !== 'assets' && !query) error(404, 'Not found');
  const {
    CONTENTFUL_SPACE: space,
    CONTENTFUL_ACCESS_TOKEN: accessToken,
    CONTENTFUL_ENVIRONMENT: environment = 'development',
  } = process.env;
  if (!space || !accessToken) error(503, 'Content is temporarily unavailable');
  const client = createClient({ space, accessToken, environment });
  let response;
  try {
    if (kind === 'assets')
      return JSON.parse(
        JSON.stringify(await (id ? client.getAsset(id) : client.getAssets()))
      );
    response = await client.getEntries(query);
  } catch (cause) {
    if (cause?.name === 'NotFound' || cause?.response?.status === 404)
      error(404, 'Not found');
    error(502, 'Content is temporarily unavailable');
  }
  response = JSON.parse(JSON.stringify(response));
  if (!id)
    return kind === 'projects'
      ? { ...response, items: sortedProjects(response.items) }
      : response;
  const entry = response.items[0];
  if (!entry) error(404, 'Not found');
  if (kind === 'projects') {
    return {
      ...entry,
      fields: {
        ...entry.fields,
        description: await richTextFromMarkdown(entry.fields.description || ''),
      },
    };
  }
  return entry;
}
