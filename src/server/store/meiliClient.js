const MEILI_HOST = 'http://127.0.0.1:7700';
const MEILI_HEADERS = {
  'Content-Type': 'application/json',
  Authorization: 'Bearer masterKey123',
};

export const newsIndex = {
  async addDocuments(docs) {
    const res = await fetch(`${MEILI_HOST}/indexes/news_posts/documents`, {
      method: 'POST',
      headers: MEILI_HEADERS,
      body: JSON.stringify(docs),
    });
    return res.json();
  },

  async search(q, options = {}) {
    const res = await fetch(`${MEILI_HOST}/indexes/news_posts/search`, {
      method: 'POST',
      headers: MEILI_HEADERS,
      body: JSON.stringify({ q, limit: options.limit || 20 }),
    });
    return res.json();
  },

  async deleteDocument(id) {
    const res = await fetch(`${MEILI_HOST}/indexes/news_posts/documents/${id}`, {
      method: 'DELETE',
      headers: MEILI_HEADERS,
    });
    return res.json();
  },
};
