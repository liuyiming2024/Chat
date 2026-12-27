#!/usr/bin/env node
/* 贴吧前端 ↔ SQL 接线回归
 * 吃过一次亏：forum_del_reply 在 forum.sql 里写好、grant 了，
 * 前端却从没调用过 —— 能发能回、删不掉。
 * 这里钉住「SQL 给出去的每个函数，前端都要真用上」，反过来也查。 */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let P = 0, F = 0;
const ok = (n, c) => { c ? (P++, console.log('  ✅ ' + n)) : (F++, console.log('  ❌ ' + n)); };
const front = fs.readFileSync(path.join(R, 'tieba/js/forum.js'), 'utf8');
const sql = fs.readFileSync(path.join(R, 'chat/supabase/forum.sql'), 'utf8');
console.log('贴吧前后端接线');
const called = new Set([...front.matchAll(/Site\.rpc\(\s*'(forum_[a-z_]+)'/g)].map(m => m[1]));
const granted = new Set([...sql.matchAll(/grant\s+execute\s+on\s+function\s+(forum_[a-z_]+)/gi)].map(m => m[1]));
const defined = new Set([...sql.matchAll(/create\s+or\s+replace\s+function\s+(forum_[a-z_]+)/gi)].map(m => m[1]));
ok('SQL 定义了 5 个 forum 函数', defined.size === 5);
ok('定义与授权一一对应', [...defined].every(n => granted.has(n)));
ok('授权集合与前端调用集合完全一致', [...granted].every(n => called.has(n)) && [...called].every(n => granted.has(n)));
ok('forum_del_reply 前端真调用（不再零调用）', called.has('forum_del_reply'));
ok('删回复走会话身份，不拿作者名当凭证', /forum_del_reply',\s*\{\s*p_reply/.test(front) && !/forum_del_reply[\s\S]{0,80}p_author/.test(front));
ok('本地模式也有对应实现', /state\.posts\.forEach\([\s\S]{0,200}?filter\(function \(r\) \{ return r\.id !== rid/.test(front));
ok('界面上真有删除按钮', /data-del-reply/.test(front) && /querySelectorAll\('\[data-del-reply\]'\)/.test(front));
ok('删除前要确认', /confirm\('删除这条回复/.test(front));
ok('删完刷新详情', /refresh\(function \(\) \{ renderDetail\(\); \}\)/.test(front));
console.log('\n通过 ' + P + '，失败 ' + F);
process.exit(F ? 1 : 0);
