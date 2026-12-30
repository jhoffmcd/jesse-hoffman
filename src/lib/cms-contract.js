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
