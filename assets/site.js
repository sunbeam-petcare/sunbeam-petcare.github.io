// Sunbeam website: tabs, the free tools and a gentle scroll-in.
document.documentElement.classList.add('js');

// FAQ tabs (arrow keys move between them, as tabs should).
document.querySelectorAll('.tabs').forEach((list) => {
  const tabs = [...list.querySelectorAll('.tab')];
  const pick = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab, false));
    tab.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) pick(tabs[(i + step + tabs.length) % tabs.length], true);
      if (e.key === 'Home') pick(tabs[0], true);
      if (e.key === 'End') pick(tabs[tabs.length - 1], true);
      if (step || e.key === 'Home' || e.key === 'End') e.preventDefault();
    });
  });
});

// The small-screen menu closes on Escape and when you tap outside it.
document.querySelectorAll('details.menu').forEach((menu) => {
  const summary = menu.querySelector('summary');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
});

// Age calculators. The figures come from the page (data-calc), written by the build.
document.querySelectorAll('form[data-calc]').forEach((form) => {
  const c = JSON.parse(form.dataset.calc);
  const error = form.querySelector('.calc-error');
  const result = form.querySelector('.calc-result');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const years = Number(form.years.value || 0);
    const months = Number(form.months.value || 0);
    const whole = Number.isInteger(years) && Number.isInteger(months);
    if (!whole || years < 0 || years > c.maxYears || months < 0 || months > 11 || years + months === 0) {
      error.lastElementChild.textContent = `Enter an age between 1 month and ${c.maxYears} years. Months go from 0 to 11.`;
      error.hidden = false;
      form.years.setAttribute('aria-invalid', 'true');
      form.years.focus();
      result.hidden = true;
      return;
    }
    error.hidden = true;
    form.years.removeAttribute('aria-invalid');
    const size = c.sizes ? c.sizes.find((s) => s.key === form.size.value) : null;
    const perYear = size ? size.perYear : c.perYear;
    const age = years + months / 12;
    const human = age <= 1 ? c.first * age : age <= 2 ? c.first + c.second * (age - 1) : c.first + c.second + perYear * (age - 2);
    const said = [years ? `${years} year${years === 1 ? '' : 's'}` : '', months ? `${months} month${months === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
    result.querySelector('.result-label').textContent = `A ${size ? size.label.toLowerCase() + ' ' : ''}${c.pet} aged ${said} is about`;
    result.querySelector('.result-number').textContent = `${Math.round(human)} human years`;
    result.hidden = false;
    result.focus();
  });
});

// Small tools. Everything stays in the browser; what people type is only ever set as text.
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const listOf = (value) => value.split(',').map((v) => v.trim()).filter(Boolean);
const tools = {
  names(form, c, out) {
    const style = c.styles.find((s) => s.key === form.style.value);
    const letter = form.letter.value.trim().toLowerCase();
    let pool = style.names.filter((n) => !letter || n.toLowerCase().startsWith(letter));
    if (!pool.length) return `No names in “${style.label}” start with “${letter.toUpperCase()}” yet. Try another letter or leave it empty.`;
    pool = pool.map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((p) => p[1]);
    out.append(el('p', pool.length === 3 ? 'How about…' : 'That letter is a rare one. How about…', 'result-label'));
    const row = el('div', null, 'name-cards');
    pool.forEach((n) => row.append(el('span', n, 'name-card')));
    out.append(row, el('p', 'Not quite? Fetch again.', 'result-note'));
  },
  birthday(form, c, out) {
    const parts = form.date.value.split('-').map(Number);
    if (parts.length !== 3 || !parts[0]) return 'Pick a date first.';
    const born = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (born > today) return 'That date is in the future. Pick one that has already happened.';
    let next = new Date(today.getFullYear(), born.getMonth(), born.getDate());
    if (next < today) next = new Date(today.getFullYear() + 1, born.getMonth(), born.getDate());
    const day = 24 * 60 * 60 * 1000;
    const days = Math.round((next - today) / day);
    const turning = next.getFullYear() - born.getFullYear();
    const who = form.pet.value.trim() || 'Your pet';
    const what = form.what.value;
    const when = next.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
    out.append(el('p', days === 0 ? `It’s today! Happy ${turning ? ordinal(turning) + ' ' : ''}${what}, ${who}.` : `${who}’s ${turning ? ordinal(turning) + ' ' : ''}${what} is in`, 'result-label'));
    if (days) out.append(el('p', `${days} day${days === 1 ? '' : 's'}`, 'result-number'), el('p', `That’s ${when}.`, 'result-label'));
    const lived = Math.round((today - born) / day);
    out.append(el('p', `${what === 'birthday' ? 'Born' : 'Came home'} on a ${born.toLocaleDateString(undefined, { weekday: 'long' })}, ${lived.toLocaleString()} day${lived === 1 ? '' : 's'} ago.`, 'result-note'));
  },
  rota(form, c, out) {
    const people = listOf(form.people.value).slice(0, 8);
    const jobs = listOf(form.jobs.value).slice(0, 8);
    if (!people.length || !jobs.length) return 'Add at least one person and one job, separated by commas.';
    const table = el('table', null, 'sheet-table');
    const head = el('tr');
    head.append(el('td'));
    jobs.forEach((j) => { const th = el('th', j); th.scope = 'col'; head.append(th); });
    table.append(head);
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach((d, di) => {
      const row = el('tr');
      const th = el('th', d);
      th.scope = 'row';
      row.append(th);
      jobs.forEach((j, ji) => row.append(el('td', people[(di + ji) % people.length])));
      table.append(row);
    });
    const sheet = el('div', null, 'sheet');
    const scroll = el('div', null, 'sheet-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', 'Pet care schedule');
    scroll.append(table);
    sheet.append(el('h2', 'Pet care schedule'), scroll, el('p', 'Tick it off as you go.', 'result-note'));
    out.append(sheet);
    return { print: true };
  },
  sitter(form, c, out) {
    const filled = c.fields.map(([name, label]) => [label, form[name].value.trim()]).filter((f) => f[1]);
    if (!filled.length) return 'Fill in at least one box.';
    const pet = form.pet.value.trim();
    const sheet = el('div', null, 'sheet');
    sheet.append(el('h2', pet ? `Looking after ${pet}` : 'Pet sitter instructions'));
    const list = el('dl');
    filled.filter((f) => f[0] !== c.fields[0][1]).forEach(([label, value]) => list.append(el('dt', label), el('dd', value)));
    sheet.append(list, el('p', 'Thank you for looking after them.', 'result-note'));
    out.append(sheet);
    return { print: true };
  },
  poster(form, c, out) {
    const v = (n) => form[n].value.trim();
    if (!v('phone')) return 'Add a phone number so people can reach you.';
    if (!v('pet') && !v('looks')) return 'Add your pet’s name or what they look like.';
    const sheet = el('div', null, 'sheet poster');
    sheet.append(el('p', (v('heading') || 'Lost pet').toUpperCase(), 'poster-head'));
    const file = form.photo.files[0];
    if (file) {
      const img = el('img');
      img.src = URL.createObjectURL(file);
      img.alt = 'Photo of the lost pet';
      sheet.append(img);
    }
    if (v('pet')) sheet.append(el('p', v('pet'), 'poster-name'));
    if (v('looks')) sheet.append(el('p', v('looks'), 'poster-line'));
    const seen = [v('where'), v('when')].filter(Boolean).join(', ');
    if (seen) sheet.append(el('p', `Last seen: ${seen}`, 'poster-line strong'));
    if (v('notes')) sheet.append(el('p', v('notes'), 'poster-line'));
    sheet.append(el('p', 'If you see them, please call', 'poster-line'), el('p', v('phone'), 'poster-phone'));
    out.append(sheet);
    return { print: true };
  },
  card(form, c, out) {
    const v = (n) => form[n].value.trim();
    if (!v('call') || !v('phone')) return 'Add who to call and their phone number.';
    const sheet = el('div', null, 'sheet');
    const card = el('div', null, 'wallet');
    card.append(el('p', 'My pets are home alone', 'wallet-head'));
    card.append(el('p', `If I am hurt or can’t get home, please call ${v('call')}:`), el('p', v('phone'), 'wallet-phone'));
    const list = el('dl');
    [['Pets', v('pets')], ['Also try', v('call2')], ['Vet', v('vet')], ['Owner', v('me')]].filter((r) => r[1]).forEach(([k, val]) => list.append(el('dt', k), el('dd', val)));
    card.append(list);
    sheet.append(card, el('p', 'Print, cut along the line and keep it with your ID. Give the person you named a key.', 'result-note'));
    out.append(sheet);
    return { print: true };
  },
  cost(form, c, out) {
    const sum = ([key, count]) => Array.from({ length: count }, (_, i) => Number(form[key + i].value) || 0);
    const all = c.groups.flatMap(sum);
    if (all.some((n) => n < 0)) return 'Costs can’t be negative. Check the boxes and try again.';
    const monthly = sum(c.groups[0]).reduce((a, b) => a + b, 0);
    const yearly = sum(c.groups[1]).reduce((a, b) => a + b, 0);
    const year = monthly * 12 + yearly;
    if (!year) return 'Type at least one cost, in whatever currency you use.';
    const code = form.currency.value;
    const show = (n) => n.toLocaleString(undefined, { ...(code ? { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' } : {}), minimumFractionDigits: 0, maximumFractionDigits: n < 100 ? 2 : 0 });
    out.append(el('p', 'Your pet costs about', 'result-label'), el('p', `${show(year)} a year`, 'result-number'));
    out.append(el('p', `That’s ${show(year / 12)} a month, or ${show(year / 365)} a day.`, 'result-label'), el('p', 'Based only on the numbers you typed. Worth every one of them.', 'result-note'));
  },
  checklist(form, c, out) {
    const list = c.lists.find((l) => l.key === form.who.value);
    const sheet = el('div', null, 'sheet');
    sheet.append(el('h2', `New pet checklist: ${list.label.toLowerCase()}`));
    list.sections.forEach(([title, items]) => {
      sheet.append(el('h3', title));
      const ul = el('ul', null, 'checks');
      items.forEach((item) => {
        const label = el('label');
        const box = el('input');
        box.type = 'checkbox';
        label.append(box, el('span', item));
        const li = el('li');
        li.append(label);
        ul.append(li);
      });
      sheet.append(ul);
    });
    out.append(sheet);
    return { print: true };
  },
};
// The cost calculator starts in US dollars; the symbol in each box follows the currency picked.
document.querySelectorAll('select[name=currency]').forEach((select) => {
  const marks = select.form.querySelectorAll('.cur');
  const show = () => {
    const code = select.value;
    let symbol = '';
    if (code) symbol = (0).toLocaleString(undefined, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/[\d\s.,]/g, '');
    marks.forEach((m) => { m.textContent = symbol; m.hidden = !symbol; });
  };
  select.addEventListener('change', show);
  show();
});
document.querySelectorAll('form[data-tool]').forEach((form) => {
  const config = JSON.parse(form.dataset.config);
  const error = form.querySelector('.calc-error');
  const out = form.querySelector('.tool-out');
  const print = form.querySelector('.print-btn');
  print.addEventListener('click', () => window.print());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    out.replaceChildren();
    const result = tools[form.dataset.tool](form, config, out);
    const failed = typeof result === 'string';
    error.lastElementChild.textContent = failed ? result : '';
    error.hidden = !failed;
    out.hidden = failed;
    print.hidden = failed || !(result && result.print);
    if (!failed) out.focus({ preventScroll: true });
    if (!failed) out.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
});

// Blank printable sheets.
document.querySelectorAll('[data-print]').forEach((button) => button.addEventListener('click', () => window.print()));

// Scroll-in.
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.isIntersecting && (entry.target.classList.add('in'), seen.unobserve(entry.target))),
    { rootMargin: '0px 0px -10% 0px' },
  );
  document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
}
