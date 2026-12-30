export const contentTypes = Object.freeze({
  pages: 'page',
  list: 'list',
  projects: 'project',
  posts: 'blogPost',
});

export function entryQuery(kind, id) {
  const content_type = Object.hasOwn(contentTypes, kind)
    ? contentTypes[kind]
    : null;
  if (!content_type) return null;
  return {
    content_type,
    ...(id ? { [kind === 'list' ? 'sys.id' : 'fields.slug']: id } : {}),
  };
}

export function sortedProjects(items) {
  const order = (entry) =>
    Number.isFinite(entry.fields?.sortOrder)
      ? entry.fields.sortOrder
      : Infinity;
  return [...items].sort((a, b) => {
    const left = order(a),
      right = order(b);
    return left === right ? 0 : left < right ? -1 : 1;
  });
}
