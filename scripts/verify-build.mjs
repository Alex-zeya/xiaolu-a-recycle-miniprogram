// 在交接包根目录执行 node scripts/verify-build.mjs [微信编译产物目录]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const repo = fileURLToPath(new URL('../', import.meta.url));
const dir = resolve(process.argv[2] || join(repo, 'smart-app/dist/build/mp-weixin'));
function check(name) {
  const path = join(dir, name);
  assert.ok(existsSync(path) && statSync(path).isFile(), '缺少编译文件 ' + name);
  return path;
}
function read(name) {
  return readFileSync(check(name), 'utf8');
}
function files(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((item) => {
    const file = join(folder, item.name);
    if (item.isDirectory()) return files(file);
    return item.isFile() ? [relative(dir, file).split(sep).join('/')] : [];
  });
}
const config = JSON.parse(read('app.json'));
const subs = config.subPackages || config.subpackages || [];
const routes = config.pages.concat(subs.flatMap((pkg) => pkg.pages.map((p) => pkg.root + '/' + p)));
assert.equal(new Set(routes).size, routes.length, '存在重复路由');
for (const route of routes) {
  for (const ext of ['js', 'json', 'wxml', 'wxss']) check(route + '.' + ext);
  JSON.parse(read(route + '.json'));
}
for (const [prefix, count] of [['customer', 24], ['support', 2], ['worker', 24]]) {
  const group = routes.filter((route) => route.startsWith('pages/' + prefix + '/'));
  assert.equal(group.length, count, prefix + ' 路由数量与交接版不同，请核对 pages.json');
}
assert.equal(config.tabBar.list.length, 4, '请核对底部导航数量');
for (const item of config.tabBar.list) {
  assert.ok(config.pages.includes(item.pagePath), '底部导航路由缺失 ' + item.pagePath);
  check(item.iconPath);
  check(item.selectedIconPath);
}
const all = files(dir);
let total = 0, main = 0, templates = 0, styles = 0;
for (const name of all) {
  const bytes = statSync(join(dir, name)).size;
  total += bytes;
  if (!subs.some((pkg) => name.startsWith(pkg.root + '/'))) main += bytes;
  if (name.endsWith('.wxml')) {
    templates++;
    for (const match of read(name).matchAll(/\bsrc=["']\/(static\/[^"'{}?#]+)["']/g)) check(match[1]);
  }
  if (name.endsWith('.wxss')) styles++;
}
const art = 'static/images/eco';
const assets = readdirSync(join(repo, 'smart-app/src', art)).filter((s) => /\.(png|jpg)$/i.test(s));
assert.ok(assets.length, '未找到主题资源');
for (const name of assets) check(art + '/' + name);
console.log('页面、导航与本地资源检查通过', { routes: routes.length, templates, styles, assets: assets.length });
console.log('编译目录文件字节数（微信计包以开发者工具为准）', { main, total });
