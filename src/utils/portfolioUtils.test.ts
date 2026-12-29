import test from 'node:test';
import assert from 'node:assert/strict';
import { isOnSite, mergePosts, mergeProjects } from './portfolioUtils';
import type { Post } from '../types';
import { parseBlocks, parseInline } from './markdown';

const project = (name: string, description = '') => ({ name, title: '', description, tech: [] });

test('mergeProjects prefers bundled details and keeps database-only projects', () => {
  const merged = mergeProjects([project('A', 'new'), project('B')], [project('A', 'old'), project('C')]);
  assert.deepEqual(merged.map((p) => p.name), ['A', 'B', 'C']);
  assert.equal(merged[0].description, 'new');
});

test('mergePosts adds bundled articles and lets a saved one replace them', () => {
  const post = (slug: string, id: string) => ({ slug, id }) as Post;
  const merged = mergePosts([post('a', 'code'), post('b', 'code')], [post('b', 'saved'), post('c', 'saved')]);
  assert.deepEqual(merged.map((p) => p.slug + p.id), ['acode', 'bsaved', 'csaved']);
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
