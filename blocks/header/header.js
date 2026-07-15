import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 900px)');

/**
 * Closes all open megamenu panels in the main nav.
 * @param {Element} navMain The main navigation element
 * @param {Element} [except] Optional trigger to leave open
 */
function closeAllPanels(navMain, except) {
  navMain.querySelectorAll('.nav-menu-item[aria-expanded="true"]').forEach((item) => {
    if (item !== except) item.setAttribute('aria-expanded', 'false');
  });
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/content/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  const sections = ['utility', 'brand', 'main'];
  sections.forEach((c, i) => {
    const section = nav.children[i];
    if (section) section.classList.add(`nav-${c}`);
  });

  // Resolve relative nav image paths against the nav fragment location (/content)
  nav.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !src.startsWith('/') && !src.startsWith('http')) {
      img.src = new URL(src, new URL(navPath, window.location)).href;
    }
  });

  // Utility bar — first link becomes the "Log In / Register" button treatment
  const navUtility = nav.querySelector('.nav-utility');
  if (navUtility) {
    const firstLink = navUtility.querySelector('li:first-child a');
    if (firstLink) firstLink.classList.add('nav-utility-cta');
  }

  // Main menu — top-level <li> with a nested <ul> becomes a click-triggered megamenu
  const navMain = nav.querySelector('.nav-main');
  const navMainList = navMain ? navMain.querySelector('ul') : null;
  if (navMain && navMainList) {
    navMainList.querySelectorAll(':scope > li').forEach((item) => {
      const panel = item.querySelector('ul');
      const label = item.querySelector(':scope > a');
      if (panel && label) {
        item.classList.add('nav-menu-item', 'nav-drop');
        item.setAttribute('aria-expanded', 'false');
        // Replace the top-level anchor with a button trigger (label only, opens panel)
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'nav-menu-trigger';
        trigger.textContent = label.textContent.trim();
        trigger.setAttribute('aria-expanded', 'false');
        label.replaceWith(trigger);
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = item.getAttribute('aria-expanded') === 'true';
          closeAllPanels(navMain);
          item.setAttribute('aria-expanded', open ? 'false' : 'true');
          trigger.setAttribute('aria-expanded', open ? 'false' : 'true');
        });
      }
    });

    // Search button appended to the main menu
    const searchLi = document.createElement('li');
    searchLi.className = 'nav-search';
    searchLi.innerHTML = '<button type="button" class="nav-search-toggle" aria-label="Search"><span class="nav-search-icon"></span></button>';
    navMainList.append(searchLi);
  }

  // Close panels on outside click / Escape
  document.addEventListener('click', (e) => {
    if (navMain && !navMain.contains(e.target)) closeAllPanels(navMain);
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && navMain) closeAllPanels(navMain);
  });

  // Mobile hamburger toggle
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => {
    const expanded = nav.getAttribute('aria-expanded') === 'true';
    nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    document.body.style.overflowY = expanded || isDesktop.matches ? '' : 'hidden';
  });
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');

  // Reset state when crossing the desktop/mobile breakpoint
  isDesktop.addEventListener('change', () => {
    nav.setAttribute('aria-expanded', 'false');
    document.body.style.overflowY = '';
    if (navMain) closeAllPanels(navMain);
  });

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
