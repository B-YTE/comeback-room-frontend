export const PAGE_SIZE = 5;
export const normalizeTag = (tag: string) => tag.trim().replaceAll(' ', '').toUpperCase();

export const sortedRoomTags = (tags: string[]) => tags.map(normalizeTag).sort();

export const roomPageParams = (tags: string[], page: number) => {
  const params = new URLSearchParams();
  for (const tag of tags) params.append('tags', tag);
  params.set('page', String(page));
  params.set('size', String(PAGE_SIZE));
  return params;
};
