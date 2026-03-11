const assert = require('node:assert');
const { describe, it } = require('node:test');
const path = require('path');
const { parseProducts } = require('../lib/product-parser');
const { parseMagazineArticles } = require('../lib/magazine-parser');
const { matchProductsToArticles, termsMatch } = require('../lib/matcher');
const { generateLinkMap } = require('../lib/link-map-generator');

const productsPath = path.join(__dirname, '..', 'sample-data', 'products.json');
const articlesPath = path.join(__dirname, '..', 'sample-data', 'magazine-articles.json');

describe('Product Parser', () => {
  it('should parse products and extract terms', () => {
    const products = parseProducts(productsPath);
    assert.ok(products.length > 0, 'Should parse at least one product');

    const gucci = products.find(p => p.name.includes('Gucci'));
    assert.ok(gucci, 'Should find Gucci product');
    assert.ok(gucci.terms.length > 0, 'Should extract terms');

    // Check that jasmine is in the terms
    const jasmineTerms = gucci.terms.filter(t => t.original.includes('jasmine'));
    assert.ok(jasmineTerms.length > 0, 'Should have jasmine in terms');
  });

  it('should deduplicate terms from ingredients and notes', () => {
    const products = parseProducts(productsPath);
    const gucci = products.find(p => p.name.includes('Gucci'));

    // jasmine grandiflorum appears in both ingredients and heart notes
    const jasmineTerms = gucci.terms.filter(t => t.original === 'jasmine grandiflorum');
    assert.strictEqual(jasmineTerms.length, 1, 'Should deduplicate jasmine grandiflorum');
  });
});

describe('Magazine Parser', () => {
  it('should parse articles and extract terms', () => {
    const articles = parseMagazineArticles(articlesPath);
    assert.ok(articles.length > 0, 'Should parse at least one article');

    const jasmineArticle = articles.find(a => a.title.includes('Jasmine'));
    assert.ok(jasmineArticle, 'Should find jasmine article');
    assert.ok(jasmineArticle.terms.length > 0, 'Should extract terms');
  });

  it('should mark keyword vs title source', () => {
    const articles = parseMagazineArticles(articlesPath);
    const jasmineArticle = articles.find(a => a.title.includes('Jasmine'));

    const keywordTerms = jasmineArticle.terms.filter(t => t.source === 'keyword');
    assert.ok(keywordTerms.length > 0, 'Should have keyword-sourced terms');
  });
});

describe('Term Matching', () => {
  it('should match exact single-token stems', () => {
    const pTerm = { original: 'jasmine', tokens: ['jasmine'], stemmed: ['jasmin'] };
    const aTerm = { original: 'jasmine', tokens: ['jasmine'], stemmed: ['jasmin'] };
    assert.ok(termsMatch(pTerm, aTerm), 'Should match jasmine to jasmine');
  });

  it('should match partial terms (containment)', () => {
    const pTerm = { original: 'jasmine grandiflorum', tokens: ['jasmine', 'grandiflorum'], stemmed: ['jasmin', 'grandiflorum'] };
    const aTerm = { original: 'jasmine', tokens: ['jasmine'], stemmed: ['jasmin'] };
    assert.ok(termsMatch(pTerm, aTerm), 'Should match jasmine grandiflorum to jasmine');
  });

  it('should not match unrelated terms', () => {
    const pTerm = { original: 'sandalwood', tokens: ['sandalwood'], stemmed: ['sandalwood'] };
    const aTerm = { original: 'jasmine', tokens: ['jasmine'], stemmed: ['jasmin'] };
    assert.ok(!termsMatch(pTerm, aTerm), 'Should not match sandalwood to jasmine');
  });
});

describe('Matcher', () => {
  it('should match Gucci Flora to jasmine article', () => {
    const products = parseProducts(productsPath);
    const articles = parseMagazineArticles(articlesPath);
    const results = matchProductsToArticles(products, articles);

    const gucciResult = results.find(r => r.product.name.includes('Gucci'));
    assert.ok(gucciResult, 'Should have matches for Gucci product');

    const jasmineMatch = gucciResult.matches.find(m => m.articleUrl.includes('jasmine'));
    assert.ok(jasmineMatch, 'Gucci Flora should match jasmine article');
    assert.ok(jasmineMatch.matchedTerms.some(t => t.includes('jasmine')), 'Should match on jasmine');
  });

  it('should match Tom Ford Oud Wood to oud article', () => {
    const products = parseProducts(productsPath);
    const articles = parseMagazineArticles(articlesPath);
    const results = matchProductsToArticles(products, articles);

    const tomFordResult = results.find(r => r.product.name.includes('Tom Ford'));
    assert.ok(tomFordResult, 'Should have matches for Tom Ford product');

    const oudMatch = tomFordResult.matches.find(m => m.articleUrl.includes('oud'));
    assert.ok(oudMatch, 'Tom Ford Oud Wood should match oud article');
  });

  it('should match La Mer to seaweed article', () => {
    const products = parseProducts(productsPath);
    const articles = parseMagazineArticles(articlesPath);
    const results = matchProductsToArticles(products, articles);

    const laMerResult = results.find(r => r.product.name.includes('La Mer'));
    assert.ok(laMerResult, 'Should have matches for La Mer product');

    const seaweedMatch = laMerResult.matches.find(m => m.articleUrl.includes('seaweed'));
    assert.ok(seaweedMatch, 'La Mer should match seaweed article');
  });

  it('should respect maxLinksPerProduct', () => {
    const products = parseProducts(productsPath);
    const articles = parseMagazineArticles(articlesPath);
    const results = matchProductsToArticles(products, articles, { maxLinksPerProduct: 1 });

    for (const result of results) {
      assert.ok(result.matches.length <= 1, `${result.product.name} should have at most 1 link`);
    }
  });
});

describe('Link Map Generator', () => {
  it('should generate a valid link map', () => {
    const products = parseProducts(productsPath);
    const articles = parseMagazineArticles(articlesPath);
    const results = matchProductsToArticles(products, articles);
    const linkMap = generateLinkMap(results);

    assert.ok(typeof linkMap === 'object', 'Link map should be an object');

    const urls = Object.keys(linkMap);
    assert.ok(urls.length > 0, 'Should have at least one product in the link map');

    for (const url of urls) {
      const entry = linkMap[url];
      assert.ok(entry.productName, 'Should have product name');
      assert.ok(Array.isArray(entry.linkedArticles), 'Should have linkedArticles array');

      for (const article of entry.linkedArticles) {
        assert.ok(article.url, 'Article should have url');
        assert.ok(article.title, 'Article should have title');
        assert.ok(typeof article.relevanceScore === 'number', 'Article should have numeric score');
        assert.ok(Array.isArray(article.matchedOn), 'Article should have matchedOn array');
      }
    }
  });
});
