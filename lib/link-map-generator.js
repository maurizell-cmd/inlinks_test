const fs = require('fs');
const path = require('path');

/**
 * Generate a JSON link map from match results.
 * Maps each product URL to its recommended magazine article links.
 */
function generateLinkMap(matchResults) {
  const linkMap = {};

  for (const result of matchResults) {
    linkMap[result.product.url] = {
      productName: result.product.name,
      brand: result.product.brand,
      linkedArticles: result.matches.map(match => ({
        url: match.articleUrl,
        title: match.articleTitle,
        excerpt: match.articleExcerpt,
        relevanceScore: match.score,
        matchedOn: match.matchedTerms
      }))
    };
  }

  return linkMap;
}

/**
 * Save the link map to a JSON file.
 */
function saveLinkMap(linkMap, outputPath) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(outputPath, JSON.stringify(linkMap, null, 2), 'utf-8');
}

/**
 * Print a human-readable summary to the console.
 */
function printSummary(matchResults, totalProducts, totalArticles) {
  const totalLinks = matchResults.reduce((sum, r) => sum + r.matches.length, 0);
  const productsWithLinks = matchResults.length;

  console.log('\nSemantic Internal Linking Report');
  console.log('================================');
  console.log(`Processed: ${totalProducts} products, ${totalArticles} magazine articles`);
  console.log(`Products with links: ${productsWithLinks}/${totalProducts}`);
  console.log(`Total link suggestions: ${totalLinks}`);
  console.log('');

  for (const result of matchResults) {
    console.log(`Product: ${result.product.name}`);
    for (const match of result.matches) {
      const terms = match.matchedTerms.join(', ');
      console.log(`  → ${match.articleTitle} (score: ${match.score}, matched: ${terms})`);
    }
    console.log('');
  }
}

module.exports = { generateLinkMap, saveLinkMap, printSummary };
