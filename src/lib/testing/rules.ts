/**
 * firestore.rules dosyasını denemelerde çalıştırır. Firebase'in kendi denetleyicisi yerine geçmez:
 * yalnızca bu dosyada kullanılan kadarını bilir. Kuralın mantığını ve ekranların kurala uyduğunu yakalar.
 */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const eq = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  if (isObj(a) && isObj(b)) return eq(Object.keys(a).sort(), Object.keys(b).sort()) && Object.keys(a).every((k) => eq(a[k], b[k]));
  return a === b;
};
const need = (ok: boolean) => {
  if (!ok) throw new Error('kural hatası');
};
/** Olmayan alana erişmek kuralda hatadır ve istek reddedilir */
const wrap = (v: unknown): unknown => {
  if (typeof v === 'string') return { raw: v, size: () => v.length };
  if (Array.isArray(v)) return { raw: v, size: () => v.length, hasOnly: (o: unknown) => v.every((x) => (raw(o) as unknown[]).some((y) => eq(x, y))), concat: (o: unknown) => wrap([...v, ...(raw(o) as unknown[])]), hasAll: (o: unknown) => (raw(o) as unknown[]).every((x) => v.some((y) => eq(x, y))), removeAll: (o: unknown) => wrap(v.filter((x) => !(raw(o) as unknown[]).some((y) => eq(x, y)))) };
  if (!isObj(v)) return v;
  const own: Obj = {
    raw: v,
    size: () => Object.keys(v).length,
    keys: () => wrap(Object.keys(v)),
    get: (k: string, other: unknown) => wrap(k in v ? v[k] : other),
    diff: (o: unknown) => {
      const b = raw(o) as Obj;
      return { affectedKeys: () => wrap([...new Set([...Object.keys(v), ...Object.keys(b)])].filter((k) => !(k in v && k in b && eq(v[k], b[k])))) };
    },
  };
  return new Proxy(own, { get: (t, k: string) => (k in v ? wrap(v[k]) : k in t ? t[k] : need(false)) });
};
const raw = (v: unknown): unknown => (Array.isArray(v) ? v.map(raw) : typeof v === 'object' && v !== null && 'raw' in v ? (v as { raw: unknown }).raw : v);
const is = (v: unknown, type: string): boolean => {
  const x = raw(v);
  return type === 'string' ? typeof x === 'string' : type === 'bool' ? typeof x === 'boolean' : type === 'map' ? isObj(x) : type === 'int' || type === 'timestamp' ? Number.isInteger(x) : false;
};
/** Köşeli ve yuvarlak ayraçları gözeterek ==, in ve is işleçlerini çağrıya çevirir */
const OPERAND = String.raw`[\w.]+(?:\[[^\]]*\]|\([^()]*\))*(?:\.[\w]+(?:\((?:\[[^\]]*\]|[^()]*)\))?)*`;
const toJs = (e: string) =>
  e
    .replace(new RegExp(`(${OPERAND}) is (\\w+)`, 'g'), "$is($1, '$2')")
    .replace(new RegExp(`('[^']*'|${OPERAND}) in (${OPERAND})`, 'g'), '$in($1, $2)')
    .replace(new RegExp(`(${OPERAND}) == (\\[[^\\]]*\\]|${OPERAND})`, 'g'), '$eq($1, $2)');

export type Ask = { op: 'get' | 'list' | 'create' | 'update' | 'delete'; path: string; uid: string | null; before: Obj | null; after?: Obj | null; now: number };
export const allows = (rules: string, { op, path, uid, before, after, now }: Ask): boolean => {
  const text = rules.replace(/\/\/.*$/gm, '');
  const [folder, id] = path.split('/');
  const block = new RegExp(`match /${folder}/\\{(\\w+)\\} \\{([\\s\\S]*?)\\n    \\}`).exec(text);
  if (!block) return false;
  const functions = [...block[2].matchAll(/function (\w+)\((\w*)\) \{\s*return ([\s\S]*?);\s*\}/g)].map(([, n, a, body]) => `const ${n} = (${a}) => ${toJs(body)};`).join('\n');
  const body = block[2].replace(/function (\w+)\((\w*)\) \{\s*return ([\s\S]*?);\s*\}/g, '');
  return [...body.matchAll(/allow ([\w, ]+): if ([\s\S]*?);/g)].some(([, ops, test]) => {
    const names = ops.split(',').map((o) => o.trim());
    if (!names.includes(op) && !(names.includes('read') && (op === 'get' || op === 'list')) && !(names.includes('write') && op !== 'get' && op !== 'list')) return false;
    try {
      const run = new Function('request', 'resource', block[1], '$is', '$in', '$eq', 'duration', `${functions}\nreturn ${toJs(test)};`);
      return (
        run(
          { auth: uid === null ? null : { uid }, time: now, resource: { data: wrap(after ?? {}) } },
          before === null ? null : { data: wrap(before) },
          id,
          is,
          (a: unknown, b: unknown) => { const list = raw(b); return Array.isArray(list) ? list.some((x) => eq(x, raw(a))) : raw(a) as string in (list as Obj); },
          (a: unknown, b: unknown) => eq(raw(a), raw(b)),
          { value: (n: number) => n * 864e5 },
        ) === true
      );
    } catch {
      return false;
    }
  });
};
