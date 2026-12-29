// KÜT oyun motoru: kurallar ve bilgisayar oyuncuları (ekrandan bağımsız)
(function (g) {
  const RENK = ['kırmızı', 'siyah', 'mavi', 'sarı'];
  // Her elin açma şartı. Sonraki ellerin kuralı gelince buraya eklenir; liste biterse son kural geçerli.
  // Her satır bir el; içindeki her [tür, boy] açılması gereken bir gruptur.
  const EL_KURALI = [
    [['kut', 3]],                                   // 1. el
    [['seri', 3]],                                  // 2. el
    [['kut', 3], ['kut', 3]],                       // 3. el
    [['seri', 3], ['seri', 3]],                     // 4. el
    [['kut', 3], ['seri', 3]],                      // 5. el
    [['kut', 4]],                                   // 6. el
    [['seri', 4]],                                  // 7. el
    [['kut', 3], ['seri', 4]],                      // 8. el
    [['kut', 4], ['kut', 4]],                       // 9. el
    [['seri', 4], ['seri', 4]],                     // 10. el
    [['kut', 4], ['seri', 4]],                      // 11. el
    [['seri', 5]],                                  // 12. el
    [['kut', 3], ['seri', 5]],                      // 13. el
    [['kut', 4], ['seri', 5]],                      // 14. el
    [['seri', 5], ['seri', 5]],                     // 15. el
    Array.from({ length: 5 }, () => ['cift', 2]),   // 16. el
  ];
  const SON = EL_KURALI.length;
  const kural = el => EL_KURALI[Math.min(el, SON) - 1];
  const ciftEli = el => kural(el)[0][0] === 'cift';
  const kuralYazi = el => {
    if (ciftEli(el)) return `${kural(el).length} Çift`;
    const k = kural(el), y = ([t, b]) => `${b}’${b === 5 ? 'li' : 'lü'} ${t === 'kut' ? 'Küt' : 'Seri'}`;
    return k.length > 1 && k.every(x => x.join() === k[0].join()) ? `${k.length} Tane ${y(k[0])}` : k.map(y).join(' + ');
  };

  function karistir(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function tasSeti() {
    const t = []; let id = 1;
    for (let k = 0; k < 2; k++) for (let r = 0; r < 4; r++) for (let s = 1; s <= 13; s++) t.push({ id: id++, r, s });
    t.push({ id: id++, j: 1 }, { id: id++, j: 1 });
    return t;
  }
  const yeniOyun = () => elBaslat({ el: 0, toplam: [0, 0, 0, 0], gecmis: [], ilk: 3 });
  function elBaslat(S) {
    const d = karistir(tasSeti());
    S.el++; S.ilk = (S.ilk + 1) % 4;
    S.eller = [0, 1, 2, 3].map(() => d.splice(0, 14));
    S.deste = d; S.atilan = []; S.kutler = []; S.acik = [0, 0, 0, 0]; S.elCeza = [0, 0, 0, 0];
    S.sira = S.ilk; S.faz = 'cek'; S.atan = -1; S.sorulan = -1; S.yeniActi = 0; S.bitiren = -1; S.karma = 0;
    return S;
  }
  const oynayan = S => S.faz === 'teklif' ? S.sorulan : S.faz === 'bitti' ? -1 : S.sira;

  function kutMu(t) {
    if (t.length < 3 || t.length > 4) return false;
    const n = t.filter(x => !x.j);
    return n.length > 0 && n.every(x => x.s === n[0].s) && new Set(n.map(x => x.r)).size === n.length;
  }
  // Seri: aynı renk ardışık sayılar. 13'ten sonra 1 gelebilir (12-13-1), devam etmez. Sıralı diziyi ya da null döner.
  function seriDuz(t) {
    if (t.length < 3 || t.length > 14) return null;
    for (const d of [t, [...t].reverse()]) {
      const i = d.findIndex(x => !x.j); if (i < 0) return null;
      for (const v of d[i].s === 1 ? [1 - i, 14 - i] : [d[i].s - i])
        if (v >= 1 && v + d.length <= 15 && d.every((x, n) => x.j || x.r === d[i].r && x.s === (v + n === 14 ? 1 : v + n))) return d;
    }
    return null;
  }
  // Taşları küt/seri olarak tanır: {tip, taslar} ya da null
  // Çift: aynı rengin aynı sayısından iki taş (biri sahte okey olabilir). Yalnız çift elinin açılışında geçer.
  const ciftMi = t => t.length === 2 && t.some(x => !x.j) && (t.some(x => x.j) || t[0].r === t[1].r && t[0].s === t[1].s);
  function grup(t, tip) {
    if (tip === 'cift') return ciftMi(t) ? { tip, taslar: t } : null;
    if (tip !== 'seri' && kutMu(t)) return { tip: 'kut', taslar: t };
    const d = tip !== 'kut' && seriDuz(t);
    return d ? { tip: 'seri', taslar: d } : null;
  }
  // Masadaki gruba taş eklenince oluşan yeni dizi, uymuyorsa null
  function ekle(k, t) {
    if (k.tip === 'cift') return null;
    if (k.tip !== 'seri') return k.taslar.length < 4 && kutMu([...k.taslar, t]) ? [...k.taslar, t] : null;
    for (const d of [[...k.taslar, t], [t, ...k.taslar]]) { const s = seriDuz(d); if (s) return s; }
    return null;
  }
  // Serinin iki ucuna da uyan taş (çoğunlukla sahte okey) için seçenekler: [{uc, s: yerine geçeceği sayı, r, taslar}]
  function uclar(k, t) {
    if (k.tip !== 'seri') return [];
    const o = [], i = k.taslar.findIndex(x => !x.j), a = k.taslar[i], n = k.taslar.length;
    const v = a.s === 1 && i > 0 ? 14 - i : a.s - i;             // serinin ilk sayısı
    if (seriDuz([t, ...k.taslar])?.[0] === t && v > 1) o.push({ uc: 'bas', s: v - 1, r: a.r, taslar: [t, ...k.taslar] });
    if (seriDuz([...k.taslar, t])?.[0] === k.taslar[0] && v + n <= 14) o.push({ uc: 'son', s: v + n === 14 ? 1 : v + n, r: a.r, taslar: [...k.taslar, t] });
    return o;
  }
  const eklenir = (k, t) => !!ekle(k, t);
  // Taş, gruptaki sahte okeyin yerine geçiyorsa yeni dizi, yoksa null
  function yerine(k, t) {
    if (t.j) return null;
    if (k.tip !== 'seri' && k.tip !== 'cift' && k.taslar.length < 4) return null;   // kütteki okey, küt 4 taşa tamamlanmadan alınmaz
    for (let i = 0; i < k.taslar.length; i++) if (k.taslar[i].j) {
      const d = k.taslar.map((x, n) => n === i ? t : x);
      if (k.tip === 'seri' ? seriDuz(d) : k.tip === 'cift' ? ciftMi(d) : kutMu(d)) return { taslar: d, okey: k.taslar[i] };
    }
    return null;
  }
  const islenir = (S, t) => S.kutler.some(k => eklenir(k, t) || yerine(k, t));
  // Bu taşı atmanın cezası. Eli bitiren son taş cezasızdır.
  function atCezasi(S, id, c) {
    const el = S.eller[S.sira], t = el.find(x => x.id === id);
    if (!t || el.length < 2) return null;
    const z = t.j ? { sebep: 'okey', c: c.okey } : islenir(S, t) ? { sebep: 'isle', c: c.isle } : null;
    return z && z.c > 0 ? z : null;
  }
  // Eldeki hazır gruplardan elin açma şartını karşılayanları seçer (fazla uzunsa kısaltır); id verilirse o taşı içereni yeğler
  function acilisSec(gruplar, el, id) {
    const sirali = [...gruplar].sort((a, b) => b.some(t => t.id === id) - a.some(t => t.id === id)), k = kural(el);
    const kirp = (g, tip, boy) => {
      if (tip === 'kut') return [...g].sort((a, b) => (b.id === id) - (a.id === id) || !!a.j - !!b.j).slice(0, boy);
      const n = Math.min(Math.max(0, g.findIndex(t => t.id === id)), g.length - boy); return g.slice(n, n + boy);
    };
    const ara = (i, kalan) => {
      if (i === k.length) return [];
      const [tip, boy] = k[i];
      for (const x of kalan) {
        const g = x.length >= boy && grup(x, tip), d = g && ara(i + 1, kalan.filter(y => y !== x));
        if (d) return [kirp(g.taslar, tip, boy), ...d];
      }
      return null;
    };
    return ara(0, sirali);
  }

  function destedenAl(S) {
    // Deste biterse atılanlar en fazla 2 kez karıştırılır; yine biterse el berabere kapanır
    if (!S.deste.length && S.atilan.length > 1 && S.karma++ < 2) S.deste = karistir(S.atilan.splice(0, S.atilan.length - 1));
    return S.deste.pop();
  }
  function cek(S) {
    const t = destedenAl(S);
    if (!t) { bitir(S, -1); return null; }
    S.eller[S.sira].push(t); S.faz = 'oyna'; S.yeniActi = 0;
    return t;
  }
  // Elde kalan taşın cezası: 1, 11, 12 ve 13 onar puan, diğerleri kendi sayısı kadar
  const deger = t => t.s === 1 || t.s > 10 ? 10 : t.s;
  // Çift elinde, atılan taşın eşini tutan ve henüz açmamış oyuncu (yoksa -1). Taş önce ona sorulur.
  function esTutan(S, t) {
    if (!ciftEli(S.el) || t.j) return -1;
    return S.eller.findIndex((e, p) => p !== S.atan && !S.acik[p] && e.some(x => !x.j && x.r === t.r && x.s === t.s));
  }
  // Atılan taş sırayla sorulur. Sırası gelen cezasız alır; başkası alırsa desteden bir taş daha + ceza.
  function yanit(S, al, ceza) {
    const p = S.sorulan;
    if (!al) {
      const es = S.es ?? -1, l = [1, 2, 3].map(i => (S.atan + i) % 4), sirali = es < 0 ? l : [es, ...l.filter(x => x !== es)];
      S.sorulan = sirali[sirali.indexOf(p) + 1] ?? -1;
      if (S.sorulan < 0) S.faz = 'cek';
      return { p, al: false };
    }
    const alinan = [S.atilan.pop()]; let c = 0;
    if (p === S.sira) { S.faz = 'oyna'; S.yeniActi = 0; }
    else {
      const e = destedenAl(S); if (e) alinan.push(e);
      c = ceza; S.elCeza[p] += c; S.toplam[p] += c; S.faz = 'cek';
    }
    S.eller[p].push(...alinan); S.sorulan = -1;
    return { p, al: true, alinan, ceza: c };
  }
  // null dönerse hamle geçerli, yoksa sebebi
  function ac(S, gruplar) {
    const p = S.sira, el = S.eller[p], n = gruplar.reduce((a, b) => a + b.length, 0), k = kural(S.el);
    if (S.faz !== 'oyna') return 'Önce taş çek.';
    if (S.yeniActi) return 'Yeni açtın. Başka taş için sıranın tekrar gelmesini bekle.';
    const g = gruplar.map((x, i) => grup(x, S.acik[p] ? null : k[i]?.[0]));
    if (!S.acik[p] && (g.length !== k.length || !g.every((x, i) => x && x.taslar.length === k[i][1]))) return `Bu el ${kuralYazi(S.el)} ile açılır.`;
    if (!g.length || !g.every(Boolean)) return 'Geçerli küt ya da seri yok.';
    if (el.length - n < 1) return 'Atmak için elinde en az 1 taş kalmalı.';
    const ids = new Set(gruplar.flat().map(t => t.id));
    S.eller[p] = el.filter(t => !ids.has(t.id));
    g.forEach(x => S.kutler.push({ p, ...x }));
    if (!S.acik[p]) { S.acik[p] = 1; S.yeniActi = 1; }
    return null;
  }
  function isle(S, id, ki, uc) {
    const p = S.sira, el = S.eller[p], t = el.find(x => x.id === id), k = S.kutler[ki];
    if (S.faz !== 'oyna') return 'Önce taş çek.';
    if (!S.acik[p]) return `Taş işlemek için önce ${kuralYazi(S.el)} açmalısın.`;
    if (S.yeniActi) return 'Yeni açtın. Başka taş için sıranın tekrar gelmesini bekle.';
    if (!t || !k || !eklenir(k, t)) return 'Bu taş oraya uymuyor.';
    if (el.length < 2) return 'Son taşını atarak bitirmelisin.';
    S.eller[p] = el.filter(x => x !== t); k.taslar = (uc && uclar(k, t).find(x => x.uc === uc)?.taslar) || ekle(k, t);
    return null;
  }
  // Masadaki sahte okeyin yerine gerçek taşı koyup okeyi ele alır
  function okeyAl(S, id, ki) {
    const p = S.sira, el = S.eller[p], t = el.find(x => x.id === id), k = S.kutler[ki];
    if (S.faz !== 'oyna') return 'Önce taş çek.';
    if (!S.acik[p]) return `Okeyi almak için önce ${kuralYazi(S.el)} açmalısın.`;
    if (S.yeniActi) return 'Yeni açtın. Okeyi almak için sıranın tekrar gelmesini bekle.';
    if (k && k.tip !== 'seri' && k.tip !== 'cift' && k.taslar.length < 4) return 'Küt 4 taş olmadan okey alınmaz. Önce eksik taş işlenmeli.';
    const y = t && k && yerine(k, t); if (!y) return 'Bu taş okeyin yerine uymuyor.';
    k.taslar = y.taslar; S.eller[p] = [...el.filter(x => x !== t), y.okey];
    return null;
  }
  function at(S, id, c) {
    const p = S.sira, i = S.eller[p].findIndex(t => t.id === id);
    if (S.faz !== 'oyna' || i < 0) return 'Şu an taş atamazsın.';
    const z = S.sonCeza = atCezasi(S, id, c);
    if (z) { S.elCeza[p] += z.c; S.toplam[p] += z.c; }
    S.atilan.push(S.eller[p].splice(i, 1)[0]); S.atan = p;
    if (!S.eller[p].length) { bitir(S, p); return null; }
    S.sira = S.sorulan = (p + 1) % 4; S.faz = 'teklif'; S.yeniActi = 0;
    S.es = esTutan(S, S.atilan[S.atilan.length - 1]); if (S.es >= 0) S.sorulan = S.es;
    return null;
  }
  function bitir(S, p) { S.faz = 'bitti'; S.bitiren = p; S.sorulan = -1; }
  function hesapla(S, jp) {
    // Eşli oyunda eli bitirenin takımına (kendisi ve karşısındaki) elde kalan taş cezası yazılmaz
    const muaf = i => S.esli && S.bitiren >= 0 && i % 2 === S.bitiren % 2;
    const kalan = S.eller.map((e, i) => muaf(i) ? 0 : e.reduce((a, t) => a + (t.j ? jp : deger(t)), 0));
    kalan.forEach((k, i) => S.toplam[i] += k);
    S.gecmis.push({ el: S.el, kalan, ceza: [...S.elCeza], bitiren: S.bitiren });
  }

  // ---- el düzeni ----
  // Eldeki taşlarla kurulabilen, verilen türde ve boydaki tüm gruplar (en çok jk sahte okeyle)
  function adaylar(el, tip, boy, jk = 0) {
    const J = el.filter(t => t.j).slice(0, jk), bul = {}, o = [], gor = new Set();
    for (const t of el) if (!t.j) (bul[t.r + '-' + t.s] ??= []).push(t);
    const dene = yerler => {
      let n = 0; const g = yerler.map(([r, s]) => bul[r + '-' + s]?.[0] || J[n++]);
      if (n > J.length || n === boy || g.some(x => !x)) return;
      const a = g.map(t => t.id).sort().join(); if (!gor.has(a)) { gor.add(a); o.push(g); }
    };
    if (tip === 'kut') { for (let s = 1; s <= 13; s++) for (let m = 1; m < 16; m++) { const r = [0, 1, 2, 3].filter(x => m >> x & 1); if (r.length === boy) dene(r.map(x => [x, s])); } }
    else for (let r = 0; r < 4; r++) for (let v = 1; v + boy <= 15; v++) dene(Array.from({ length: boy }, (_, i) => [r, v + i === 14 ? 1 : v + i]));
    return o;
  }
  // En çok taşı küt/serilere yerleştiren dizilim (sahte okeysiz). yeg: eşitlikte yeğlenen tür
  function dizilim(el, yeg) {
    const say = {}, top = [];
    const tur = t => t.r * 13 + t.s - 1;
    for (const t of el) if (!t.j) (say[tur(t)] ??= []).push(t);
    const gr = {};
    for (const [tip, boylar] of [['kut', [3, 4]], ['seri', [3, 4, 5]]]) for (const b of boylar) for (const g of adaylar(el, tip, b)) {
      const k = g.map(tur), en = Math.min(...k); (gr[en] ??= []).push({ k, p: b + (tip === yeg ? .4 : 0) + (tip === 'seri' ? b * .001 : 0) });
    }
    const turler = Object.keys(say).map(Number).sort((a, b) => a - b), n = {}; turler.forEach(k => n[k] = say[k].length);
    const bel = new Map();
    const coz = i => {
      while (i < turler.length && (!n[turler[i]] || !gr[turler[i]])) i++;
      if (i >= turler.length) return { p: 0, l: null };
      const a = i + ':' + turler.map(k => n[k]).join(''); if (bel.has(a)) return bel.get(a);
      let en = coz(i + 1);
      for (const g of gr[turler[i]]) if (g.k.every(k => n[k] > 0)) {
        g.k.forEach(k => n[k]--); const x = coz(i); g.k.forEach(k => n[k]++);
        if (x.p + g.p > en.p) en = { p: x.p + g.p, l: { k: g.k, s: x.l } };
      }
      bel.set(a, en); return en;
    };
    for (let l = coz(0).l; l; l = l.s) top.push(l.k.map(k => say[k].pop()));
    return top;
  }
  const cikar = (el, g) => { const s = new Set(g.flat().map(t => t.id)); return el.filter(t => !s.has(t.id)); };
  const kaplama = el => dizilim(el).reduce((a, g) => a + g.length, 0);
  // Elin açma şartını karşılayan en iyi gruplar, yoksa null
  // Eldeki çiftler; hedefe yetmiyorsa sahte okeyle tamamlar
  function ciftler(el, hedef = 0) {
    const m = {}, o = [], tek = [], J = el.filter(t => t.j);
    for (const t of el) if (!t.j) (m[t.r + '-' + t.s] ??= []).push(t);
    for (const l of Object.values(m)) (l.length > 1 ? o : tek).push(l.slice(0, 2));
    o.sort((a, b) => b[0].s - a[0].s); tek.sort((a, b) => b[0].s - a[0].s);
    if (o.length < hedef && o.length + Math.min(J.length, tek.length) >= hedef) while (o.length < hedef) o.push([tek.shift()[0], J.shift()]);
    return o;
  }
  function acilisBul(el, no) {
    if (ciftEli(no)) { const n = kural(no).length, c = ciftler(el, n); return c.length >= n && el.length > n * 2 ? c.slice(0, n) : null; }
    const k = kural(no); let en = null;
    const ara = (kalan, i, g) => {
      if (i === k.length) {
        const p = kaplama(kalan) + 3 * kalan.filter(t => t.j).length + g.flat().reduce((a, t) => a + (t.j ? 0 : deger(t)), 0) * .01;
        if (kalan.length && (!en || p > en.p)) en = { p, g }; return;
      }
      for (const jk of [0, 1, 2]) { const a = adaylar(kalan, k[i][0], k[i][1], jk); if (a.length) { a.slice(0, k.length > 1 ? 14 : 30).forEach(x => ara(cikar(kalan, x), i + 1, [...g, x])); if (en) break; } }
    };
    ara(el, 0, []); return en && en.g;
  }
  // Açtıktan sonra indirilebilecek her şey, sahte okeyliler dahil
  function hepsiniBul(el, yeg) {
    const o = dizilim(el, yeg); let kalan = cikar(el, o);
    for (let a; kalan.some(t => t.j) && (a = [...adaylar(kalan, 'kut', 3, 1), ...adaylar(kalan, 'seri', 3, 1)]).length;) { o.push(a[0]); kalan = cikar(kalan, a[0]); }
    return o;
  }
  // Açma şartına kaç taş kaldığı
  const kalip = {};
  function kaliplar(tip, boy) {
    if (kalip[tip + boy]) return kalip[tip + boy];
    const o = [];
    if (tip === 'kut') { for (let s = 0; s < 13; s++) for (let m = 1; m < 16; m++) { const r = [0, 1, 2, 3].filter(x => m >> x & 1); if (r.length === boy) o.push(r.map(x => x * 13 + s)); } }
    else for (let r = 0; r < 4; r++) for (let v = 0; v + boy <= 14; v++) o.push(Array.from({ length: boy }, (_, i) => r * 13 + (v + i) % 13));
    return kalip[tip + boy] = o;
  }
  function uzaklik(el, no) {
    if (ciftEli(no)) return Math.max(0, kural(no).length - ciftler(el).length - el.filter(t => t.j).length);
    const n = new Int8Array(52), k = kural(no); let j = 0, en = 99;
    for (const t of el) t.j ? j++ : n[t.r * 13 + t.s - 1]++;
    const ara = (i, eksik) => {
      if (eksik >= en) return; if (i === k.length) { en = eksik; return; }
      for (const g of kaliplar(...k[i])) {
        let e = 0; for (const x of g) if (n[x] < 1) e++;
        if (e === g.length || eksik + e >= en) continue;
        if (i + 1 === k.length) { en = eksik + e; continue; }
        const v = g.filter(x => n[x] > 0); v.forEach(x => n[x]--); ara(i + 1, eksik + e); v.forEach(x => n[x]++);
      }
    };
    ara(0, 0); return Math.max(0, en - j);
  }
  // Taşın eldeki diğer taşlarla grup kurma şansı
  function yakin(t, el, no, acik) {
    const w = tip => !acik && kural(no).some(k => k[0] === tip) ? 3 : 1; let p = 0;
    for (const x of el) if (x !== t && !x.j) {
      if (x.s === t.s && x.r !== t.r) p += 2 * w('kut');
      if (x.r === t.r) { const d = Math.min(Math.abs(x.s - t.s), 13 - Math.abs(x.s - t.s)); if (d === 1) p += 2 * w('seri'); if (d === 2) p += w('seri'); }
    }
    return p;
  }

  // ---- bilgisayar ----
  // Çift elinde taşın eşi masada ya da atılanlarda göründüyse tutmanın faydası yok
  const esiCikti = (S, t) => [...S.atilan, ...S.kutler.flatMap(k => k.taslar)].some(x => x !== t && !x.j && x.r === t.r && x.s === t.s);
  function botIster(S, p, ceza) {
    const t = S.atilan[S.atilan.length - 1], el = S.eller[p], sirasi = p === S.sira, yeni = [...el, t];
    if (S.acik[p]) return sirasi && (!!t.j || islenir(S, t) || kaplama(yeni) > kaplama(el));
    const once = uzaklik(el, S.el), sonra = uzaklik(yeni, S.el);
    if (sirasi) return !!t.j || sonra < once || !ciftEli(S.el) && kaplama(yeni) > kaplama(el);
    return sonra < once && sonra <= 1 && Math.random() < (ceza <= 10 ? .6 : ceza <= 30 ? .4 : .15) / (sonra + 1);
  }
  function botHamle(S, c) {
    const p = oynayan(S);
    if (S.faz === 'teklif') return { t: 'yanit', ...yanit(S, botIster(S, p, c.ceza), c.ceza) };
    if (S.faz === 'cek') { cek(S); return { t: 'cek', p }; }
    const el = S.eller[p];
    if (!S.acik[p]) {
      const k = acilisBul(el, S.el);
      if (k && !ac(S, k)) return { t: 'ac', p };
    } else if (!S.yeniActi) {
      for (const k of hepsiniBul(el)) if (!ac(S, [k])) return { t: 'ac', p };
      for (const t of el) for (let i = 0; i < S.kutler.length; i++) if (!t.j && !okeyAl(S, t.id, i)) return { t: 'okeyAl', p, tas: t };
      for (const t of el) for (let i = 0; i < S.kutler.length; i++) if (eklenir(S.kutler[i], t) && !isle(S, t.id, i)) return { t: 'isle', p, tas: t };
    }
    const acik = S.acik[p], bos = new Set(cikar(el, dizilim(el))), gercek = el.filter(t => !t.j);
    const cift = !acik && ciftEli(S.el);
    const sec = !gercek.length ? el : acik && gercek.some(t => bos.has(t)) ? gercek.filter(t => bos.has(t)) : gercek;
    let iyi = null, en = -1e9;
    for (const t of sec) {
      const v = (t.j ? 25 : deger(t)) * (acik ? 1 : .3) - (cift ? (esiCikti(S, t) ? 0 : 12) : 3 * yakin(t, el, S.el, acik)) - (atCezasi(S, t.id, c)?.c || 0) - (acik ? 0 : 60 * uzaklik(el.filter(x => x !== t), S.el) + (cift || bos.has(t) ? 0 : 10));
      if (v > en) { en = v; iyi = t; }
    }
    at(S, iyi.id, c);
    return { t: 'at', p, tas: iyi };
  }
  g.KUT = { SON, deger,  ciftEli, ciftler, uzaklik, RENK, kural, kuralYazi, yeniOyun, elBaslat, oynayan, grup, eklenir, uclar, acilisSec, acilisBul, hepsiniBul, cikar, cek, yanit, ac, isle, okeyAl, yerine, islenir, atCezasi, at, hesapla, botHamle };
})(typeof window === 'undefined' ? globalThis : window);
