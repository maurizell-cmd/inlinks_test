const fs = require('fs');
const natural = require('natural');

const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

function parseMagazineArticles(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  return raw.map(article => {
    const rawTerms = [];

    // Collect keywords
    if (article.keywords && Array.isArray(article.keywords)) {
      article.keywords.forEach(keyword => {
        rawTerms.push({ text: keyword.toLowerCase(), source: 'keyword' });
      });
    }

    // Tokenize title for additional terms
    if (article.title) {
      const titleTokens = tokenizer.tokenize(article.title.toLowerCase());
      // Filter out common stop words
      const stopWords = new Set(['the', 'a', 'an', 'is', 'in', 'of', 'to', 'for', 'and', 'or', 'you', 'your', 'how', 'what', 'why', 'top', 'best', 'need', 'know', 'everything']);
      titleTokens
        .filter(t => !stopWords.has(t) && t.length > 2)
        .forEach(token => {
          rawTerms.push({ text: token, source: 'title' });
        });
    }

    // Deduplicate by text, preferring keyword source
    const seen = new Map();
    rawTerms.forEach(term => {
      if (!seen.has(term.text) || term.source === 'keyword') {
        seen.set(term.text, term);
      }
    });

    const terms = Array.from(seen.values()).map(term => {
      const tokens = tokenizer.tokenize(term.text);
      const stemmed = tokens.map(t => stemmer.stem(t));
      return {
        original: term.text,
        tokens,
        stemmed,
        source: term.source
      };
    });

    return {
      url: article.url,
      title: article.title,
      excerpt: article.excerpt || '',
      terms
    };
  });
}

module.exports = { parseMagazineArticles };
