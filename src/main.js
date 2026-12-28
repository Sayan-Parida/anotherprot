import { mountAvatar } from './avatar.js';
import { icon, label } from './icons.js';
import { mountLandscape } from './landscape.js';
import { portfolio } from './portfolio.js';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function outline(name, className) {
  const node = element('span', className);
  node.innerHTML = icon(name);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function publicUrl(value) {
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol)) return url.href;
  } catch {}
  return '';
}

function renderPortfolio() {
  for (const node of all('[data-person]')) node.textContent = portfolio[node.dataset.person];
  for (const node of all('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
  document.title = `${portfolio.name} · ${portfolio.profession.replace(/\b\w/g, letter => letter.toUpperCase())}`;
  $('h1').setAttribute('aria-label', `Hi, I'm ${portfolio.name} — a ${portfolio.profession} who enjoys building useful things.`);
  $('#avatar').setAttribute('aria-label', `Wave to pixel ${portfolio.name}`);

  const contactNames = [['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['email', 'Email']];
  const contactLinks = contactNames.map(([key, name]) => {
    const value = portfolio.contacts[key]?.trim();
    const url = key === 'email' ? (value ? `mailto:${value}` : '') : publicUrl(value);
    return { key, name, url };
  });
  const intro = $('#intro-socials');
  const contact = $('#contact-list');
  const available = contactLinks.filter(({ url }) => url);
  for (const { key, name, url } of contactLinks) {
    const link = element('a', 'icon-control');
    link.href = url || '#contact';
    label(link, url ? name : `${name} contact details`, key);
    intro.append(link);
  }
  if (available.length) {
    for (const { name, url } of available) {
      const link = element('a', 'entry-link', name);
      link.href = url;
      const entry = element('div', 'entry');
      entry.append(link);
      contact.append(entry);
    }
  } else contact.append(element('p', 'empty-note', 'Contact details are forthcoming.'));

  if (portfolio.experience.length) {
    const list = element('ul', 'experience-list');
    list.append(...portfolio.experience.map(({ name, role, status, location, description }) => {
      const entry = element('li', 'experience-entry');
      const heading = element('div', 'experience-heading');
      heading.append(element('h3', '', name));
      if (status) heading.append(element('span', 'experience-status', status));
      entry.append(heading, element('p', 'experience-role', role));
      if (location) entry.append(element('p', 'experience-location', location));
      if (description) entry.append(element('p', 'experience-description', description));
      return entry;
    }));
    $('#experience-list').replaceChildren(list);
  }
  for (const project of portfolio.projects) {
    const details = element('details', 'project');
    const summary = element('summary');
    const heading = element('span');
    heading.append(element('span', 'project-name', project.name), element('span', 'project-short', project.description));
    summary.append(outline(project.icon, `project-emblem ${project.color}`), heading, outline('down', 'project-chevron'));
    details.append(summary, element('p', 'project-detail', project.detail));
    $('#project-list').append(details);
  }
}

function mountGallery() {
  const list = $('#gallery-list');
  const dialog = $('#gallery-dialog');
  const rows = [
    ['day', 'Summer afternoon', 'Cumulus clouds over a Japanese temple and a sunlit meadow.'],
    ['dusk', 'Last light', 'The temple and meadow lit by the last golden light of the day.'],
    ['night', 'Moon over Nara', 'A moonlit meadow, with amber light inside the temple and stone lanterns.']
  ];
  let opener;
  for (const [asset, title, description] of rows) {
    const tile = element('button', 'gallery-tile');
    tile.type = 'button';
    tile.setAttribute('aria-label', `View ${title}`);
    const image = element('img');
    image.width = 480;
    image.height = 184;
    image.loading = 'lazy';
    image.alt = '';
    image.src = `assets/${asset}-thumb.webp`;
    tile.append(image, element('span', '', title));
    tile.addEventListener('click', () => {
      opener = tile;
      dialog.querySelector('p').textContent = title;
      const enlarged = dialog.querySelector('img');
      enlarged.alt = description;
      enlarged.src = `assets/${asset}.webp`;
      dialog.showModal();
    });
    list.append(tile);
  }
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}

function mountNavigation(landscape) {
  const theme = $('#theme');
  const links = all('.dock a');
  let night = document.documentElement.dataset.theme === 'night';
  let scheduled = false;

  function applyTheme(next, save = true) {
    night = next;
    document.documentElement.dataset.theme = night ? 'night' : 'day';
    $('meta[name="theme-color"]').content = night ? '#121922' : '#f8f6f0';
    label(theme, night ? 'Switch to day' : 'Switch to night', night ? 'moon' : 'sun');
    landscape.setNight(night);
    if (save) {
      try { localStorage.setItem('sayan-theme', night ? 'night' : 'day'); } catch {}
    }
  }

  const sections = links.slice(1).map(link => [document.querySelector(link.hash), link]);
  sections.sort(([a], [b]) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

  function markSection() {
    scheduled = false;
    let active = links[0];
    const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    const explicit = links.find(link => link.hash === location.hash);
    for (const [section, link] of sections) {
      if (section.getBoundingClientRect().top <= Math.max(140, innerHeight * .3)) active = link;
    }
    if (atBottom) active = explicit || sections.at(-1)[1];
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function scheduleSection() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(markSection);
  }

  theme.addEventListener('click', () => applyTheme(!night));
  window.addEventListener('scroll', scheduleSection, { passive: true });
  window.addEventListener('resize', scheduleSection);
  window.addEventListener('hashchange', scheduleSection);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.altKey || event.metaKey || $('#gallery-dialog').open) return;
    const target = event.target;
    if (target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (event.key.toLowerCase() === 'd') applyTheme(false);
    if (event.key.toLowerCase() === 'n') applyTheme(true);
  });
  applyTheme(night, false);
  markSection();
}

renderPortfolio();
mountGallery();
mountAvatar($('#avatar'));
mountNavigation(mountLandscape($('.scene')));
