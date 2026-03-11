const path = require('path');
const { parseProducts } = require('./lib/product-parser');
const { parseMagazineArticles } = require('./lib/magazine-parser');
const { matchProductsToArticles } = require('./lib/matcher');
const { generateLinkMap, saveLinkMap, printSummary } = require('./lib/link-map-generator');

function parseArgs(args) {
  const options = {
    productsPath: path.join(__dirname, 'sample-data', 'products.json'),
    articlesPath: path.join(__dirname, 'sample-data', 'magazine-articles.json'),
    outputPath: path.join(__dirname, 'output', 'link-map.json'),
    maxLinks: 3,
    minScore: 0.1
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--products':
        options.productsPath = args[++i];
        break;
      case '--articles':
        options.articlesPath = args[++i];
        break;
      case '--output':
        options.outputPath = args[++i];
        break;
      case '--max-links':
        options.maxLinks = parseInt(args[++i], 10);
        break;
      case '--min-score':
        options.minScore = parseFloat(args[++i]);
        break;
      case '--help':
        console.log('Usage: node semantic-linker.js [options]');
        console.log('');
        console.log('Options:');
        console.log('  --products <path>    Path to products JSON file');
        console.log('  --articles <path>    Path to magazine articles JSON file');
        console.log('  --output <path>      Path for output link map JSON');
        console.log('  --max-links <n>      Max article links per product (default: 3)');
        console.log('  --min-score <n>      Minimum relevance score threshold (default: 0.1)');
        console.log('  --help               Show this help message');
        process.exit(0);
    }
  }

  return options;
}

function run(options) {
  // Parse input data
  const products = parseProducts(options.productsPath);
  const articles = parseMagazineArticles(options.articlesPath);

  // Match products to articles
  const matchResults = matchProductsToArticles(products, articles, {
    minScore: options.minScore,
    maxLinksPerProduct: options.maxLinks
  });

  // Generate and save link map
  const linkMap = generateLinkMap(matchResults);
  saveLinkMap(linkMap, options.outputPath);

  // Print summary
  printSummary(matchResults, products.length, articles.length);
  console.log(`Link map saved to: ${options.outputPath}`);

  return linkMap;
}

// Run if called directly
if (require.main === module) {
  const options = parseArgs(process.argv.slice(2));
  run(options);
}

module.exports = { run, parseArgs };
