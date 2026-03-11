const fs = require('fs');
const natural = require('natural');

const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

function parseProducts(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  return raw.map(product => {
    const rawTerms = [];

    // Collect ingredients
    if (product.ingredients && Array.isArray(product.ingredients)) {
      product.ingredients.forEach(ingredient => {
        rawTerms.push(ingredient.toLowerCase());
      });
    }

    // Collect all notes (top, heart, base)
    if (product.notes && typeof product.notes === 'object') {
      for (const layer of Object.values(product.notes)) {
        if (Array.isArray(layer)) {
          layer.forEach(note => {
            rawTerms.push(note.toLowerCase());
          });
        }
      }
    }

    // Deduplicate raw terms
    const uniqueRawTerms = [...new Set(rawTerms)];

    // Create stemmed terms for matching, keeping the original term for display
    const terms = uniqueRawTerms.map(term => {
      const tokens = tokenizer.tokenize(term);
      const stemmed = tokens.map(t => stemmer.stem(t));
      return {
        original: term,
        tokens,
        stemmed
      };
    });

    return {
      url: product.url,
      name: product.name,
      brand: product.brand,
      category: product.category,
      terms
    };
  });
}

module.exports = { parseProducts };
