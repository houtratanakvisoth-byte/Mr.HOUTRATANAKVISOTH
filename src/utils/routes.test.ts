import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLocation, pathFor } from './routes';

test('page addresses round-trip', () => {
  assert.equal(pathFor('blog', 'my-article'), '/blog/my-article/');
  assert.deepEqual(parseLocation('/blog/my-article/', ''), { route: 'blog', slug: 'my-article' });
  assert.deepEqual(parseLocation('/projects/', ''), { route: 'projects', slug: '' });
  assert.deepEqual(parseLocation('/', ''), { route: 'home', slug: '' });
});

test('links shared earlier still open their page', () => {
  assert.deepEqual(parseLocation('/', '#/projects'), { route: 'projects', slug: '' });
  assert.deepEqual(parseLocation('/', '#/blog/my-article'), { route: 'blog', slug: 'my-article' });
  assert.deepEqual(parseLocation('/cv/', '#/'), { route: 'home', slug: '' });
  assert.deepEqual(parseLocation('/', '#/admin/login'), { route: 'admin-login', slug: '' });
});

test('sign-in results in the hash do not change the page', () => {
  assert.deepEqual(parseLocation('/', '#error=access_denied'), { route: 'home', slug: '' });
});
