const natural = require('natural');

const stemmer = natural.PorterStemmer;

/**
 * Check if two terms match via stemmed comparison.
 * Supports exact stem match and partial/containment match.
 */
function termsMatch(productTerm, articleTerm) {
  // Exact stem match (single-token terms)
  if (productTerm.stemmed.length === 1 && articleTerm.stemmed.length === 1) {
    return productTerm.stemmed[0] === articleTerm.stemmed[0];
  }

  // Check if all stemmed tokens of one term appear in the other
  const productSet = new Set(productTerm.stemmed);
  const articleSet = new Set(articleTerm.stemmed);

  // Product term contained in article term (e.g., "jasmine" in "jasmine essential oil")
  const productInArticle = productTerm.stemmed.every(s => articleSet.has(s));
  // Article term contained in product term (e.g., "jasmine" in "jasmine grandiflorum")
  const articleInProduct = articleTerm.stemmed.every(s => productSet.has(s));

  return productInArticle || articleInProduct;
}

/**
 * Match products against magazine articles.
 * Returns an array of match results sorted by relevance score.
 */
function matchProductsToArticles(products, articles, options = {}) {
  const { minScore = 0.1, maxLinksPerProduct = 3 } = options;
  const results = [];

  for (const product of products) {
    const productMatches = [];

    for (const article of articles) {
      const matchedTerms = [];

      for (const pTerm of product.terms) {
        for (const aTerm of article.terms) {
          if (termsMatch(pTerm, aTerm)) {
            matchedTerms.push({
              productTerm: pTerm.original,
              articleTerm: aTerm.original,
              articleTermSource: aTerm.source
            });
            break; // Don't double-count this product term
          }
        }
      }

      if (matchedTerms.length === 0) continue;

      // Calculate relevance score
      // Weight keyword matches higher than title-only matches
      let score = 0;
      for (const match of matchedTerms) {
        score += match.articleTermSource === 'keyword' ? 1.0 : 0.5;
      }

      // Normalize by the max possible matches
      const maxPossible = Math.min(product.terms.length, article.terms.length);
      const normalizedScore = maxPossible > 0 ? score / maxPossible : 0;

      // Clamp to 0-1 range
      const finalScore = Math.min(1, normalizedScore);

      if (finalScore >= minScore) {
        productMatches.push({
          productUrl: product.url,
          productName: product.name,
          articleUrl: article.url,
          articleTitle: article.title,
          articleExcerpt: article.excerpt,
          score: Math.round(finalScore * 100) / 100,
          matchedTerms: [...new Set(matchedTerms.map(m => m.productTerm))]
        });
      }
    }

    // Sort by score descending and limit
    productMatches.sort((a, b) => b.score - a.score);
    const topMatches = productMatches.slice(0, maxLinksPerProduct);

    if (topMatches.length > 0) {
      results.push({
        product: {
          url: product.url,
          name: product.name,
          brand: product.brand
        },
        matches: topMatches
      });
    }
  }

  return results;
}

module.exports = { matchProductsToArticles, termsMatch };
