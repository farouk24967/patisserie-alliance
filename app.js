(function () {
  const $ = id => document.getElementById(id);
  const S = window.SITE || {};
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let lang = read('alliance_langue', 'fr'); if (!TEXTES[lang]) lang = 'fr';
  let categories = [], products = null, cat = '', mode = 'ici', type = 'macommande';
  let cart = read('alliance_liste', {});
  const t = k => TEXTES[lang][k];
  const unit = u => ({ 'la pièce': t('piece'), 'le kg': t('kg'), 'la boîte': t('boite'), 'la part': t('part') })[u] || u || '';
  const money = n => n.toLocaleString('fr-FR') + ' DA';

  const all = () => (products || []).filter(p => p.visible);
  const priceOf = p => p.prix != null ? money(Number(p.prix)) + ' ' + unit(p.unite) : t('prixMag');
  const btn = (cls, text, onclick, label) => { const b = el('button', { type: 'button', className: cls, textContent: text, onclick }); if (label) b.setAttribute('aria-label', label); return b; };

  // Apparition au défilement
  const watcher = 'IntersectionObserver' in window && new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); watcher.unobserve(x.target); } }), { threshold: .08 });
  const reveal = e => { if (watcher) { e.classList.add('reveal'); watcher.observe(e); } };

  function menu() {
    const list = all(), cats = [...new Set([...categories.map(c => c.nom), ...list.map(p => p.categorie).filter(Boolean)])];
    if (!cats.includes(cat)) cat = '';
    $('chips').replaceChildren(...['', ...cats].map(c => {
      const b = btn('', c || t('tout'), () => { cat = c; menu(); });
      b.setAttribute('aria-pressed', c === cat); return b;
    }));
    const q = $('q').value.trim().toLowerCase();
    const shown = list.filter(p => (!cat || p.categorie === cat) && [p.nom, p.categorie, p.description].join(' ').toLowerCase().includes(q));
    // Toutes les catégories s'affichent, même vides (sauf pendant une recherche)
    const groups = q ? [...new Set(shown.map(p => p.categorie || ''))] : cat ? [cat] : [...cats, ...(shown.some(p => !p.categorie) ? [''] : [])];
    $('grid').replaceChildren(...groups.map(g => {
      const items = shown.filter(p => (p.categorie || '') === g);
      const banner = el('div', { className: 'banner' }, el('div', {}, el('h3', { textContent: g || t('autres') })), el('span', { className: 'count', textContent: items.length }));
      const photo = items.find(p => p.photo_url);
      if (photo) banner.append(el('img', { src: photo.photo_url, alt: '' }));
      const rows = el('div', { className: 'rows' }, ...items.map(p => {
        const open = btn('open', '', () => sheet(p));
        if (p.photo_url) open.append(el('img', { src: p.photo_url, alt: '', loading: 'lazy' }));
        const text = el('span', { className: 'txt' }, el('b', { textContent: p.nom, dir: 'auto' }), el('em', { textContent: p.disponible ? priceOf(p) : t('epuise') }));
        if (p.description) text.append(el('small', { textContent: p.description, dir: 'auto' }));
        open.append(text);
        const add = btn('round', '+', ev => { qty(p.id, 1); fly(ev.currentTarget); }, t('ajouter') + ' ' + p.nom);
        add.disabled = !p.disponible;
        const row = el('article', { className: 'item' }, open, add); reveal(row); return row;
      }));
      reveal(banner);
      return el('div', {}, banner, rows);
    }));
    $('vide').hidden = products === null || shown.length > 0 || (!q && !cat && groups.length > 0);
  }

  // Fiche produit
  let chosen = null, howMany = 1;
  function drawSheet() {
    $('fqte').textContent = howMany;
    $('fadd').textContent = chosen.disponible ? t('panier') + (chosen.prix != null ? ' · ' + money(chosen.prix * howMany) : '') : t('epuise');
    $('fadd').disabled = $('fplus').disabled = $('fmoins').disabled = !chosen.disponible;
  }
  function sheet(p) {
    chosen = p; howMany = 1;
    $('fimg').hidden = !p.photo_url; if (p.photo_url) $('fimg').src = p.photo_url;
    $('fimg').alt = $('fnom').textContent = p.nom;
    $('fdesc').textContent = p.description || '';
    $('fingr').textContent = p.ingredients ? t('ingr') + ' : ' + p.ingredients : '';
    $('fprix').textContent = priceOf(p);
    drawSheet(); $('fiche').showModal();
  }
  function fly(from) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const a = from.getBoundingClientRect(), dot = el('span', { className: 'dot' });
    document.body.append(dot);
    dot.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(1)` }, { transform: `translate(${innerWidth / 2}px,${innerHeight - 50}px) scale(.4)` }], { duration: 650, easing: 'cubic-bezier(.5,-.3,.7,1)' }).onfinish = () => {
      dot.remove(); $('cartbar').classList.remove('bump'); void $('cartbar').offsetWidth; $('cartbar').classList.add('bump');
    };
  }

  // Panier
  const lines = () => all().filter(p => p.disponible && cart[p.id] > 0).map(p => ({ p, n: cart[p.id] }));
  function qty(id, d) { cart[id] = Math.max(0, Math.min(99, (cart[id] || 0) + d)); if (!cart[id]) delete cart[id]; keep('alliance_liste', cart); basket(); }
  function totalText(l) {
    const sum = l.reduce((s, x) => s + (x.p.prix != null ? x.p.prix * x.n : 0), 0);
    const unknown = l.some(x => x.p.prix == null);
    return unknown ? (sum ? money(sum) + ' + ' : '') + t('prixMag') : money(sum);
  }
  const lineTotal = x => x.p.prix != null ? money(x.p.prix * x.n) : t('prixMag');
  function cartRow(x) {
    const r = el('div', { className: 'line' });
    if (x.p.photo_url) r.append(el('img', { src: x.p.photo_url, alt: '' }));
    const step = el('div', { className: 'stepper' },
      btn('', x.n === 1 ? '🗑' : '−', () => qty(x.p.id, -1), t('retirer')), el('b', { textContent: x.n }), btn('', '+', () => qty(x.p.id, 1), t('ajouter')));
    r.append(el('div', {}, el('b', { textContent: x.p.nom }), el('small', { textContent: priceOf(x.p) })), el('div', { className: 'end' }, el('b', { textContent: lineTotal(x) }), step));
    return r;
  }
  function basket() {
    const l = lines(), n = l.reduce((s, x) => s + x.n, 0);
    $('cartbar').hidden = !n; document.body.classList.toggle('hascart', !!n);
    $('cartbar').replaceChildren(el('span', { className: 'bag' }, '🛍️', el('i', { textContent: n })),
      el('span', { className: 'mid' }, el('b', { textContent: t('commande') }), el('small', { textContent: t('voirP') })), el('span', { textContent: totalText(l) }));
    $('lines').replaceChildren(...l.map(cartRow));
    $('total').textContent = totalText(l);
    if (!n && $('cart').open) $('cart').close();
  }
  function choices(box, keys, active, pick, icons) {
    $(box).replaceChildren(...keys.map(k => {
      const b = btn('', (icons ? icons[k] + ' ' : '') + t(k), () => { pick(k); choices(box, keys, k, pick, icons); });
      b.setAttribute('aria-pressed', k === active); return b;
    }));
  }
  const OCC = { macommande: '🛍️', anniv: '🎂', fiancailles: '💍', mariage: '💐', autre: '✨' };
  const drawModes = () => { choices('mode', ['ici', 'emporter'], mode, k => { mode = k; drawModes(); }); $('tablebox').hidden = mode !== 'ici'; $('nombox').classList.toggle('full', mode !== 'ici'); };

  // Les numéros WhatsApp (un par magasin) : le client choisit
  const numbers = () => (window.MAGASINS || []).filter(m => m.whatsapp);
  let shopIndex = 0;
  const pickNumber = () => $('wachoix').showModal();
  function drawNumbers() {
    $('rshops').replaceChildren(...numbers().map((m, i) => {
      const b = btn('', '', () => { shopIndex = i; drawNumbers(); preview(); });
      b.append(el('b', { textContent: m.nom, dir: 'ltr' }), el('span', { textContent: m.tel, dir: 'ltr' }));
      b.setAttribute('aria-pressed', i === shopIndex); return b;
    }));
    $('walist').replaceChildren(...numbers().map(m => el('a', { className: 'link', href: 'https://wa.me/' + m.whatsapp, target: '_blank', rel: 'noopener', onclick: () => $('wachoix').close() },
      el('i', { textContent: '💬' }), el('div', {}, el('b', { textContent: m.nom, dir: 'ltr' }), el('small', { textContent: t(m.adresse) || m.adresse }), el('small', { textContent: m.tel, dir: 'ltr' })))));
  }

  // Réservation envoyée sur WhatsApp
  let tab = 'formulaire', people = 0;
  function message() {
    if (tab === 'libre') return $('rlibre').value.trim();
    const date = $('rdate').value.split('-').reverse().join('/');
    const info = [[t('date'), date], [t('heure'), $('rheure').value], [t('personnes'), people || ''], [t('prenom').replace(/ \(.*\)/, ''), $('rnom').value.trim()], [t('details'), $('rdet').value.trim()]];
    return [t('bonjour'), t('souhaite') + ' : ' + t(type), ...info.filter(x => x[1]).map(x => x[0] + ' : ' + x[1]), t('merci')].join('\n');
  }
  function preview() {
    const m = message();
    $('rnb').textContent = people || '–'; $('rmsg').textContent = m;
    const shop = numbers()[shopIndex];
    if (m && shop) $('rsend').href = 'https://wa.me/' + shop.whatsapp + '?text=' + encodeURIComponent(m); else $('rsend').removeAttribute('href');
    if (shop) $('rcall').href = 'tel:+' + shop.whatsapp;
    $('rsend').setAttribute('aria-disabled', !m || !shop);
  }
  function drawTabs() {
    choices('rtabs', ['formulaire', 'libre'], tab, k => { tab = k; drawTabs(); });
    $('formulaire').hidden = tab !== 'formulaire'; $('libre').hidden = tab !== 'libre'; preview();
  }
  const drawTypes = () => choices('types', Object.keys(OCC), type, k => { type = k; preview(); }, OCC);
  const reserve = k => { if (k) type = k; tab = 'formulaire'; drawTypes(); drawTabs(); $('resa').showModal(); };

  // Écran à montrer au serveur
  function showTicket() {
    const l = lines(); if (!l.length) return;
    const table = mode === 'ici' && $('ctable').value;
    $('ttitre').textContent = t(mode) + (table ? ' · ' + t('table') + ' ' + table : '');
    $('tlines').replaceChildren(...l.map(x => el('div', { className: 'tline' }, el('i', { textContent: x.n + '×' }), el('b', { textContent: x.p.nom, dir: 'auto' }), el('span', { textContent: lineTotal(x) }))));
    $('ttotal').textContent = totalText(l);
    $('tmsg').textContent = [$('cnom').value.trim(), $('cnote').value.trim()].filter(Boolean).join('\n');
    $('theure').textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Algiers' });
    $('cart').close(); $('ticket').showModal();
  }

  // Ouvert / fermé, calculé à l'heure d'Algérie
  function status() {
    if (!S.HORAIRES) return;
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Algiers' }));
    const now = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    const open = (S.HORAIRES[d.getDay()] || []).some(([a, b]) => now >= a && now < b);
    $('etat').hidden = false; $('etat').classList.toggle('ouvert', open);
    $('etat').textContent = (open ? '🟢 ' + t('ouvert') : '🔴 ' + t('ferme'));
  }

  function links() {
    const tel = '+213' + S.TELEPHONE.replace(/\s/g, '').replace(/^0/, '');
    $('appel').href = 'tel:' + tel;
    const list = [
      ['📞', t('appeler'), S.TELEPHONE, 'tel:' + tel],
      ['💬', 'WhatsApp', t('choisirNum'), numbers().length && '#whatsapp'],
      ['📘', 'Facebook', t('suivre'), S.FACEBOOK], ['📸', 'Instagram', t('suivre'), S.INSTAGRAM],
      ['🎵', 'TikTok', t('suivre'), S.TIKTOK], ['⭐', t('avis'), 'Google', S.AVIS_GOOGLE],
      ['✉️', t('email'), S.EMAIL, S.EMAIL && 'mailto:' + S.EMAIL]
    ].filter(x => x[3]);
    $('links').replaceChildren(...list.map(([icon, title, sub, href]) => {
      const a = el('a', { className: 'link', href }, el('i', { textContent: icon }), el('div', {}, el('b', { textContent: title }), el('small', { textContent: sub, dir: sub === S.TELEPHONE ? 'ltr' : 'auto', style: sub === S.TELEPHONE && lang === 'ar' ? 'text-align:right' : '' })), el('span', { textContent: lang === 'ar' ? '‹' : '›' }));
      if (href === '#whatsapp') a.onclick = e => { e.preventDefault(); pickNumber(); };
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }));
  }

  // Logos des réseaux sociaux dans le pied de page (seulement ceux qui ont un lien)
  function socials() {
    const list = [['Facebook', 'facebook-f', S.FACEBOOK], ['Instagram', 'instagram', S.INSTAGRAM], ['TikTok', 'tiktok', S.TIKTOK], ['WhatsApp', 'whatsapp', numbers().length && '#whatsapp']].filter(x => x[2]);
    $('socials').replaceChildren(...list.map(([name, icon, href]) => {
      const a = el('a', { href, target: '_blank', rel: 'noopener', title: name }, el('i', { className: 'fa-brands fa-' + icon }));
      if (href === '#whatsapp') { a.removeAttribute('target'); a.onclick = e => { e.preventDefault(); pickNumber(); }; }
      a.setAttribute('aria-label', name); return a;
    }));
  }

  // Avis : écrits par les clients, affichés après validation par le gérant (4 au maximum)
  let reviews = null, stars = 0;
  const card = a => el('figure', { className: 'review' },
    el('div', { className: 'note5', title: a.note + '/5', textContent: '★'.repeat(a.note) + '☆'.repeat(5 - a.note) }),
    el('blockquote', { textContent: a.texte, dir: 'auto' }),
    el('figcaption', {}, el('i', { textContent: [...a.nom.trim()][0].toUpperCase() }), el('b', { textContent: a.nom, dir: 'auto' })));
  // Avis copiés depuis Google (voir config.js)
  function googleReviews() {
    const G = window.GOOGLE_AVIS;
    $('gavis').hidden = !G;
    if (!G) return;
    $('gnote').replaceChildren(el('b', { textContent: G.note.toLocaleString('fr-FR') + ' / 5', dir: 'ltr' }), el('span', { textContent: G.total + ' ' + t('gavisN') + ' ' + G.date }));
    $('greviews').replaceChildren(...G.liste.map(a => { const c = card(a); c.querySelector('blockquote').lang = 'en'; return c; }));
    $('gall').href = G.lien;
  }
  function avis() {
    $('avislien').hidden = !S.AVIS_GOOGLE;
    if (S.AVIS_GOOGLE) $('avislien').href = S.AVIS_GOOGLE;
    const shown = (reviews || []).filter(a => a.approuve).slice(0, 4);
    $('reviews').replaceChildren(...shown.map(card));
    googleReviews();
    $('noreview').hidden = reviews === null || shown.length > 0;
    drawStars();
  }
  const loadReviews = () => Store.reviews().then(l => { reviews = l; avis(); }).catch(e => console.error(e));
  function drawStars() {
    $('pick').setAttribute('aria-label', t('votreNote'));
    $('pick').replaceChildren(...[1, 2, 3, 4, 5].map(n => {
      const b = btn(n <= stars ? 'on' : '', '★', () => { stars = n; $('amsg').textContent = ''; drawStars(); }, n + '/5');
      b.setAttribute('aria-pressed', n === stars); return b;
    }));
  }

  // Les magasins dans le pied de page
  function footerShops() {
    $('fshops').replaceChildren(...(window.MAGASINS || []).map(m => el('p', {},
      el('a', { target: '_blank', rel: 'noopener', href: 'https://www.google.com/maps/dir/?api=1&destination=' + m.lat + ',' + m.lng + '&destination_place_id=' + m.placeId, textContent: '📍 ' + (t(m.adresse) || m.adresse) }),
      el('a', { href: 'tel:+213' + m.tel.replace(/\s/g, '').replace(/^0/, ''), textContent: '📞 ' + m.tel, dir: 'ltr' }))));
  }

  // Les deux magasins : carte et itinéraire
  function shops() {
    $('shops').replaceChildren(...(window.MAGASINS || []).map(m => {
      // L'adresse peut être un code traduit (adr1, adr2) ou un texte libre
      const adresse = t(m.adresse) || m.adresse;
      const map = el('iframe', { src: 'https://maps.google.com/maps?q=' + m.lat + ',' + m.lng + '&z=16&hl=' + lang + '&output=embed', title: m.nom, loading: 'lazy' });
      const go = el('a', { className: 'btn', target: '_blank', rel: 'noopener', textContent: '🧭 ' + t('itineraire'),
        href: 'https://www.google.com/maps/dir/?api=1&destination=' + m.lat + ',' + m.lng + '&destination_place_id=' + m.placeId });
      const call = el('a', { className: 'tel', href: 'tel:+213' + m.tel.replace(/\s/g, '').replace(/^0/, ''), textContent: m.tel, dir: 'ltr' });
      return el('article', { className: 'shop' }, map, el('div', {}, el('h3', { textContent: m.nom, dir: 'ltr' }), el('p', { textContent: adresse }), call, go));
    }));
  }

  function translate() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    document.querySelectorAll('[data-p]').forEach(e => { e.placeholder = t(e.dataset.p); e.setAttribute('aria-label', t(e.dataset.p)); });
    document.querySelectorAll('.x').forEach(e => e.setAttribute('aria-label', t('fermer')));
    [...$('langs').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
    $('occ').replaceChildren(...Object.keys(OCC).filter(k => k !== 'macommande').map(k => el('button', { type: 'button', onclick: () => reserve(k) }, el('span', { textContent: OCC[k] }), t(k))));
    $('rlibre').placeholder = t('libre'); $('rlibre').setAttribute('aria-label', t('libre'));
    drawModes(); drawTypes(); drawNumbers(); drawTabs(); socials(); avis(); shops(); footerShops(); links(); status(); menu(); basket(); sticky();
    $('wafloat').hidden = !numbers().length;
    document.querySelectorAll('[data-resa]').forEach(b => b.hidden = !numbers().length);
  }
  const sticky = () => document.documentElement.style.setProperty('--top', document.querySelector('.top').offsetHeight + 'px');

  $('langs').onclick = e => { if (e.target.dataset.l) { lang = e.target.dataset.l; cat = ''; keep('alliance_langue', lang); translate(); } };
  $('q').oninput = menu;
  $('cartbar').onclick = () => $('cart').showModal();
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('vider').onclick = () => { cart = {}; keep('alliance_liste', cart); basket(); };
  $('montrer').onclick = showTicket;
  $('retour').onclick = () => { $('ticket').close(); $('cart').showModal(); };
  $('fplus').onclick = () => { howMany = Math.min(99, howMany + 1); drawSheet(); };
  $('fmoins').onclick = () => { howMany = Math.max(1, howMany - 1); drawSheet(); };
  $('fadd').onclick = () => { qty(chosen.id, howMany); fly($('fadd')); $('fiche').close(); };
  $('rplus').onclick = () => { people = Math.min(2000, people + 1); preview(); };
  $('rmoins').onclick = () => { people = Math.max(0, people - 1); preview(); };
  $('resa').addEventListener('input', preview);
  document.querySelectorAll('[data-resa]').forEach(b => b.onclick = () => reserve());
  document.querySelectorAll('.w h2, .maison img, #occ, #links').forEach(reveal);
  $('ecrire').onclick = () => { $('amsg').textContent = ''; $('noter').showModal(); };
  $('nf').onsubmit = async e => {
    e.preventDefault();
    const nom = $('anom').value.trim(), texte = $('atexte').value.trim();
    if (!stars) return $('amsg').textContent = t('choisir');
    if (!nom || texte.length < 3) return $('amsg').textContent = t('incomplet');
    $('aok').disabled = true;
    try { await Store.addReview({ nom, texte, note: stars }); $('nf').reset(); stars = 0; drawStars(); $('amsg').textContent = t('recu'); }
    catch (err) { console.error(err); $('amsg').textContent = t('echec'); }
    finally { $('aok').disabled = false; }
  };
  loadReviews();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadReviews(); });
  $('wafloat').onclick = e => { e.preventDefault(); pickNumber(); };
  $('rdate').min = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
  window.addEventListener('resize', sticky);
  setInterval(status, 60000);
  translate();
  // Les changements faits dans le tableau de bord apparaissent sans recharger
  const refresh = () => Promise.all([Store.list(), Store.categories().catch(e => { console.error(e); return []; })]).then(([l, c]) => { products = l; categories = c; menu(); basket(); }).catch(e => { console.error(e); if (products === null) { products = []; menu(); } });
  window.addEventListener('storage', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
})();
