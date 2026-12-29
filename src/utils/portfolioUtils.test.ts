import test from 'node:test';
import assert from 'node:assert/strict';
import { isOnSite, mergeProjects } from './portfolioUtils';
import { parseBlocks, parseInline } from './markdown';

const project = (name: string, description = '') => ({ name, title: '', description, tech: [] });

test('mergeProjects prefers bundled details and keeps database-only projects', () => {
  const merged = mergeProjects([project('A', 'new'), project('B')], [project('A', 'old'), project('C')]);
  assert.deepEqual(merged.map((p) => p.name), ['A', 'B', 'C']);
  assert.equal(merged[0].description, 'new');
});

test('isOnSite accepts only the named site', () => {
  assert.ok(isOnSite('https://www.linkedin.com/in/x', 'linkedin.com'));
  assert.ok(isOnSite('github.com/x', 'github.com'));
  assert.ok(!isOnSite('mr-soth-cvs.pages.dev', 'linkedin.com'));
  assert.ok(!isOnSite('https://notgithub.com', 'github.com'));
});

test('parseBlocks groups lists and keeps an unclosed code block', () => {
  const blocks = parseBlocks('### T\n1. a\n2. b\n- c\n\ntext\n```js\nx');
  assert.deepEqual(blocks.map((b) => b.type), ['h3', 'ol', 'ul', 'p', 'code']);
});

test('parseInline reads bold, code and links', () => {
  assert.deepEqual(parseInline('a **b** `c` [d](https://e.f)').map((p) => p.type),
    ['text', 'bold', 'text', 'code', 'text', 'link']);
});
