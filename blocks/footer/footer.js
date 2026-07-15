import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const SOCIAL = ['x', 'facebook', 'linkedin', 'youtube', 'flickr'];

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/content/footer';
  const fragment = await loadFragment(footerPath);

  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  // Resolve relative nav image paths against the footer fragment location
  footer.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !src.startsWith('/') && !src.startsWith('http')) {
      img.src = new URL(src, new URL(footerPath, window.location)).href;
    }
  });

  const sections = [...footer.children];
  // Sections 0-3 = link columns; second-to-last = copyright text; last = legal links
  const columns = sections.slice(0, 4);
  const copyrightText = sections[sections.length - 2];
  const legalLinks = sections[sections.length - 1];

  // Group the four columns into a top region
  const top = document.createElement('div');
  top.className = 'footer-columns';
  columns.forEach((col) => {
    col.classList.add('footer-column');
    top.append(col);
  });

  // Tag the social column (Connect With Us) and turn its links into icon links
  columns.forEach((col) => {
    const heading = col.querySelector('h2, h3, p');
    if (heading && /connect with us/i.test(heading.textContent)) {
      col.classList.add('footer-social-column');
      col.querySelectorAll('a').forEach((a) => {
        const key = SOCIAL.find((s) => new RegExp(s, 'i').test(a.textContent.trim()));
        if (key) {
          a.classList.add('footer-social-icon', `footer-social-${key}`);
          a.setAttribute('aria-label', a.textContent.trim());
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener');
        }
      });
    }
    // Report Outage column: first link is a CTA button
    if (heading && /report outage/i.test(heading.textContent)) {
      col.classList.add('footer-report-column');
      const cta = col.querySelector('a');
      if (cta) cta.classList.add('footer-cta');
    }
  });

  // Bottom bar: copyright text + legal links
  const bottom = document.createElement('div');
  bottom.className = 'footer-bottom';
  if (copyrightText) { copyrightText.classList.add('footer-copyright'); bottom.append(copyrightText); }
  if (legalLinks) { legalLinks.classList.add('footer-legal'); bottom.append(legalLinks); }

  footer.textContent = '';
  footer.className = 'footer-inner';
  footer.append(top, bottom);

  block.append(footer);
}
