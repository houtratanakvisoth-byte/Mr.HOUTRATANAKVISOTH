import type { Post } from './types';

// Publishable key only. Postgres grants and row policies enforce access.
const url = 'https://jsljwqizrfkavewcuzcx.supabase.co';
const apikey = 'sb_publishable_qfs_bNZtFo90aJ6BSS4VxA_sqav5W_s';

async function request(path: string, token = '', method = 'GET', data?: unknown) {
  const response = await fetch(url + path, {
    method, cache: 'no-store',
    headers: { apikey, 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(method === 'PATCH' || method === 'DELETE' ? { Prefer: 'return=representation' } : {}) },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Request failed');
  const raw = await response.text();
  const result = raw ? JSON.parse(raw) : null;
  if ((method === 'PATCH' || method === 'DELETE') && !result?.length) throw new Error('No change');
  return result;
}

const rest = '/rest/v1/';
async function portfolio() {
  const [[row], articles] = await Promise.all([
    request(rest + 'cv_portfolio?id=eq.1'),
    request(rest + 'cv_posts?select=article&order=created_at.desc'),
  ]);
  const posts: Post[] = articles.map((r: {article: Post}) => r.article);
  return { profile: row.profile, cvData: row.cv, posts,
    categories: Array.from(new Set([...row.categories, ...posts.map(p => p.category)])) };
}

async function admin(token: string) {
  const [account, [member]] = await Promise.all([
    request('/auth/v1/user', token),
    request(rest + 'cv_admins?select=id', token),
  ]);
  if (!member || member.id !== account.id || !account.email_confirmed_at ||
      account.email?.toLowerCase() !== 'houtratanakvisoth@gmail.com') {
    throw new Error('Access denied');
  }
  return { username: 'Administrator', role: 'admin' };
}

// Keep the existing view response contract on static hosting.
export async function blogApi(path: string, options: RequestInit = {}): Promise<Response> {
  const json = Response.json.bind(Response);
  const body = JSON.parse(String(options.body || '{}'));
  const token = new Headers(options.headers).get('Authorization')?.replace(/^Bearer /, '') || '';
  try {
    if (path === '/api/portfolio') return json(await portfolio());
    if (path === '/api/contact') {
      await request(rest + 'cv_messages', '', 'POST', body);
      return json({ok:true});
    }
    if (path === '/api/newsletter') {
      await request(rest + 'rpc/cv_subscribe', '', 'POST', {address:body.email});
      return json({ok:true});
    }
    if (path === '/api/auth/status') return json({setupRequired:false});
    if (path === '/api/auth/login') {
      const session = await request('/auth/v1/token?grant_type=password', '', 'POST',
        {email:body.username, password:body.password});
      const user = await admin(session.access_token);
      return json({token:session.access_token, user});
    }
    if (path === '/api/auth/logout') {
      await request('/auth/v1/logout?scope=local', token, 'POST');
      return json({ok:true});
    }
    const user = await admin(token);
    if (path === '/api/auth/me') return json({authenticated:true, user});
    const inbox = () => request(rest + 'cv_messages?order=createdAt.desc',token);
    if (path === '/api/admin/overview') {
      const [site,messages,subscribers] = await Promise.all([portfolio(),inbox(),
        request(rest + 'cv_subscribers?order=subscribedAt.desc',token)]);
      return json({...site,messages,subscribers});
    }
    if (path === '/api/admin/profile') {
      await request(rest + 'cv_portfolio?id=eq.1',token,'PATCH',{profile:body});
      return json({profile:body});
    }
    const id = path.split('/')[4];
    const filter = '?id=eq.' + encodeURIComponent(id || '');
    if (path.startsWith('/api/admin/messages/') && options.method === 'DELETE') {
      await request(rest + 'cv_messages' + filter,token,'DELETE');
      return json({messages:await inbox()});
    }
    if (path.startsWith('/api/admin/posts')) {
      const table = rest + 'cv_posts';
      if (options.method === 'DELETE') {
        await request(table + filter,token,'DELETE');
      } else {
        const key = id || crypto.randomUUID();
        const previous = id ? (await request(table + filter,token))[0].article :
          {views:0,date:new Date().toISOString().slice(0,10),slug:key};
        const minutes = Math.max(1, Math.ceil(body.content.trim().split(/\s+/).length / 200));
        const article = {...previous,...body,id:key,readTime:minutes + ' min read'};
        if (id) await request(table + filter,token,'PATCH',{article});
        else await request(table,token,'POST',{id:key,article});
      }
      return json(await portfolio());
    }
    return json({error:'Unknown action'},{status:404});
  } catch {
    return json({error:path.includes('/auth/') ? 'Check your administrator email, password and access.' :
      'Could not complete the request. Check your input and connection or sign in again.'},{status:400});
  }
}
