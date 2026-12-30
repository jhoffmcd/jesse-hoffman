import { readCms } from '#lib/server/cms.js';
export async function load({ params }) {
  const project = await readCms('projects', params.slug);
  return project.fields;
}
