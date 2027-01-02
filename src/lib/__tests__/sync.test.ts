import { emptyState } from '@/state/model';
import { pending, reduceSynced, Synced, SyncAction } from '@/state/sync';
import type { Action, Draft } from '@/state/model';
import { toDay } from '../calendar';
import { apply, ownPart, Tree } from '../cloudDoc';

const today = toDay('2027-03-18');
const draft: Draft = { name: '10 sayfa kitap', time: '08:40', why: '', title: '', goal: 4, weeks: null };

/** Sahte bulut ve cihazlar: çevrimdışı cihazın değişikliği bekler */
const world = () => {
  let doc: Tree = {};
  const devices: Device[] = [];
  class Device {
    s: Synced = { app: emptyState(today), uid: null, base: null };
    online = true;
    constructor() { devices.push(this); }
    act(a: Action | SyncAction) { this.s = reduceSynced(this.s, a); this.flush(); return this; }
    login(uid = 'ben') { this.act({ type: 'account', uid, today }); return this.pull(); }
    pull() { if (this.online && this.s.uid) this.act({ type: 'remote', tree: doc, today }); return this; }
    flush() {
      const p = pending(this.s);
      if (!p || !this.online) return;
      doc = apply(doc, p);
      this.s = reduceSynced(reduceSynced(this.s, { type: 'sent', patch: p }), { type: 'landed', patch: p });
      devices.forEach((d) => d !== this && d.pull());
    }
    connect() { this.online = true; this.pull(); this.flush(); return this; }
    days(id = 'a') { return Object.keys(this.s.app.chains.find((c) => c.id === id)?.days ?? {}).sort(); }
    ids() { return this.s.app.chains.map((c) => c.id); }
  }
  return { device: () => new Device(), doc: () => doc };
};
const add = (id: string): Action => ({ type: 'add', id, draft, today });
const mark = (day: string, m: 1 | null = 1, id = 'a'): Action => ({ type: 'mark', id, day, mark: m });

test('girişten önceki kayıt hesaba taşınır, öbür cihazda açılır', () => {
  const w = world();
  w.device().act(add('a')).act(mark('2027-03-18')).login();
  const b = w.device().login();
  expect(b.days()).toEqual(['2027-03-18']);
  b.act(mark('2027-03-18', null));
  expect(b.days()).toEqual([]);
});
test('iki cihazda ayrı tutulan zincirler girişte birleşir', () => {
  const w = world();
  const a = w.device().act(add('a')).login();
  const b = w.device().act(add('b')).login();
  expect(a.ids()).toEqual(['a', 'b']);
  expect(b.ids()).toEqual(['a', 'b']);
});
test('çevrimdışı işaret bağlanınca gider, ötekinin işaretini silmez', () => {
  const w = world();
  const a = w.device().act(add('a')).login();
  const b = w.device().login();
  b.online = false;
  b.act(mark('2027-03-17'));
  a.act(mark('2027-03-18')).act({ type: 'next', id: 'a', day: '2027-03-18', text: 'iyi' });
  b.connect();
  expect(a.days()).toEqual(['2027-03-17', '2027-03-18']);
  expect(b.days()).toEqual(['2027-03-17', '2027-03-18']);
  expect(b.s.app.chains[0].next).toEqual({ '2027-03-18': 'iyi' });
});
test('boş zincir buluttaki dolu zinciri silmez', () => {
  const w = world();
  const a = w.device().act(add('a')).act(mark('2027-03-18')).login();
  w.device().act(add('a')).login();
  expect(a.days()).toEqual(['2027-03-18']);
});
test('silinen zincir geri gelmez, artakalan parça gösterilmez', () => {
  const w = world();
  const a = w.device().act(add('a')).login();
  const b = w.device().login();
  b.online = false;
  b.act(mark('2027-03-17'));
  a.act({ type: 'remove', id: 'a' });
  b.connect();
  expect(a.ids()).toEqual([]);
  expect(b.ids()).toEqual([]);
});
test('başka hesapla girilince önceki hesabın kaydı karışmaz', () => {
  const w = world();
  const a = w.device().act(add('a')).login('ben');
  a.s = reduceSynced(a.s, { type: 'account', uid: 'o', today });
  expect(a.ids()).toEqual([]);
});
test('değişiklik yoksa gönderilecek bir şey de yok, kayıt aynı nesne kalır', () => {
  const w = world();
  const a = w.device().act(add('a')).login();
  expect(pending(a.s)).toBeNull();
  const before = a.s;
  a.pull();
  expect(a.s.app).toBe(before.app);
  expect(JSON.stringify(w.doc())).not.toContain('reminders');
});

test('buluttaki bildirim alanları eşitlemede silinmez', () => {
  const doc = { chains: {}, sound: true, anahtar: 'k', cihazlar: { c1: {} } } as Tree;
  expect(ownPart(doc)).toEqual({ chains: {}, sound: true });
});
