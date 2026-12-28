// Đối chiếu tiêu chí trong spec với validation.md và tên các ca kiểm thử.
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const errors: string[] = [];
const tests = globSync(['tests/**/*.{test,spec}.ts', 'tests/e2e/base.ts']).map((f) => readFileSync(f, 'utf8')).join('\n');
const tagged = new Set([...tests.matchAll(/\[([A-Z]{2}-\d{2})\]/g)].map((m) => m[1]!));
// Vài ca chạy theo bảng, mã nằm trong dữ liệu của it.each.
for (const m of tests.matchAll(/\['([A-Z]{2}-\d{2})'/g)) tagged.add(m[1]!);

const known = new Set<string>();
let auto = 0;
let hand = 0;
let open = 0;
for (const spec of globSync('docs/features/game/**/spec.md')) {
  const dir = dirname(spec);
  const ids = [...(readFileSync(spec, 'utf8').split('## Acceptance Criteria')[1] ?? '').matchAll(/^- ([A-Z]{2}-\d{2})\./gm)].map((m) => m[1]!);
  ids.forEach((id) => known.add(id));
  if (!existsSync(`${dir}/validation.md`)) {
    errors.push(`${dir}: thiếu validation.md`);
    continue;
  }
  if (!existsSync(`${dir}/tasks.md`)) errors.push(`${dir}: thiếu tasks.md`);
  const rows = readFileSync(`${dir}/validation.md`, 'utf8').split('\n').filter((l) => /^\| [A-Z]{2}-\d{2} /.test(l));
  for (const id of ids) {
    const mine = rows.filter((r) => r.startsWith(`| ${id} `));
    if (!mine.length) errors.push(`${id}: chưa có ca trong ${dir}/validation.md`);
    else if (mine.some((r) => /Chưa đạt/.test(r))) open++;
    else if (mine.every((r) => /Kiểm tay/.test(r))) hand++;
    else if (!tagged.has(id)) errors.push(`${id}: validation.md ghi là chạy tự động nhưng không có ca kiểm thử nào mang mã này`);
    else auto++;
  }
  for (const r of rows) if (!ids.includes(r.slice(2, 7))) errors.push(`${r.slice(2, 7)}: có trong ${dir}/validation.md nhưng không có trong spec`);
}
for (const id of tagged) if (!known.has(id)) errors.push(`${id}: có trong tên ca kiểm thử nhưng không có trong spec`);

console.log(`${known.size} tiêu chí: ${auto} có ca tự động, ${hand} chỉ kiểm tay, ${open} chưa đạt.`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
