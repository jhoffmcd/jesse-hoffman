import { json } from '@sveltejs/kit';
import { readCms } from '#lib/server/cms.js';
export async function GET({ params }) {
  return json(await readCms(params.kind, params.id));
}
