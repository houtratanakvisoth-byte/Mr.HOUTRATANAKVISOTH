import test from 'node:test';
import assert from 'node:assert/strict';
import { applySaved, isOnSite, mergePosts, mergeProjects, withSocialLinks } from './portfolioUtils';
import type { CVData, Post, Profile } from '../types';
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

test('withSocialLinks keeps real saved links and replaces others', () => {
  const bundled = { github: 'https://github.com/a', linkedin: 'https://www.linkedin.com/in/a' } as Profile;
  const old = withSocialLinks({ github: '', linkedin: 'mr-soth-cvs.pages.dev' } as Profile, bundled);
  assert.equal(old.linkedin, bundled.linkedin);
  assert.equal(old.github, bundled.github);
  const saved = withSocialLinks({ github: 'https://github.com/b', linkedin: 'https://www.linkedin.com/in/b' } as Profile, bundled);
  assert.equal(saved.linkedin, 'https://www.linkedin.com/in/b');
});

test('applySaved replaces the old portfolio address and keeps other saved rows', () => {
  const personalData = [{ label: 'Full Name', value: 'X' }, { label: 'Portfolio & Web Platform', value: 'mr-soth-cvs.pages.dev' }];
  const rows = applySaved({ cvData: { personalData, projects: [] } as unknown as CVData }).cvData.personalData;
  assert.equal(rows[0].value, 'X');
  assert.match(rows[1].value, /^https:\/\/houtratanakvisoth-byte\.github\.io\//);
});
