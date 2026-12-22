export const artworkUrl = ''

export const fallbackEpisodes = [1, 2, 3, 4, 5, 6, 7].map((part) => ({
  id: `fb-${part}`,
  part_number: part,
  title: part === 7 ? 'Coming Soon • Talenta Perpus USU' : `Part ${part}`,
  ig_url: part === 7 ? null : 'https://www.instagram.com/usumfs/',
  preview_text: part === 7 ? 'sedang ditulis di buku catatan' : 'Cuplikan menyusul.',
  content: '',
  cover_url: null,
  status: part === 6 ? 'new' : part === 7 ? 'coming_soon' : 'published',
}))
