import { readCms } from '#lib/server/cms.js';
export async function load() {
  const { items: projects } = await readCms('projects');
  return { projects };
}
