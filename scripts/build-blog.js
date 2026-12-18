/**
 * Generador automático del Blog para Free Tour Cartagena
 * Lee los artículos publicados en Sanity.io y genera:
 *   - blog/index.html (portada del blog con filtros por idioma y categoría)
 *   - blog/<slug>.html (página estática SEO para cada artículo)
 *   - Actualiza sitemap.xml automáticamente
 *
 * Variables de entorno en Vercel:
 *   SANITY_PROJECT_ID  (requerida para leer Sanity)
 *   SANITY_DATASET     (opcional, por defecto "production")
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT_DIR, 'blog');
const SITEMAP_PATH = path.join(ROOT_DIR, 'sitemap.xml');
const SITE_URL = 'https://www.freewalkingtourcartagena.com';
const DEFAULT_IMAGE = `${SITE_URL}/images/old-city-5.jpg`;

const SANITY_PROJECT_ID = (process.env.SANITY_PROJECT_ID || '18elq1d9').trim();
const SANITY_DATASET = (process.env.SANITY_DATASET || 'production').trim();
const SANITY_API_VERSION = '2024-01-01';

const TOURS_CTA = {
  'free-walking-tour': {
    es: {
      title: 'Free Walking Tour Cartagena',
      desc: 'Recorre la Ciudad Amurallada y Getsemaní con nuestros guías oficiales de sombrilla amarilla. Salidas diarias desde Plaza Santa Teresa.',
      btn: 'Reservar Free Tour',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'Free Walking Tour Cartagena',
      desc: 'Explore the Walled City and Getsemaní with our official yellow umbrella local guides. Daily departures from Plaza Santa Teresa.',
      btn: 'Book Free Tour',
      url: '/?book=true',
    },
  },
  bazurto: {
    es: {
      title: 'Bazurto Market Food Tour',
      desc: 'Vive el mercado más auténtico de Cartagena con guía local: frutas tropicales, almuerzo típico y cerveza fría al final.',
      btn: 'Reservar Tour de Bazurto',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'Bazurto Market Food Tour',
      desc: 'Experience Cartagena’s most authentic local market safely with our guide: tropical fruits, traditional lunch, and a cold beer.',
      btn: 'Book Bazurto Tour',
      url: '/?book=true',
    },
  },
  palenque: {
    es: {
      title: 'Tour a San Basilio de Palenque (2x1 con Black History)',
      desc: 'Conoce el primer pueblo libre de América e incluye GRATIS un Private Black History Walking Tour con Edgar Verbel.',
      btn: 'Reservar Tour a Palenque',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'San Basilio de Palenque Tour (2-in-1 with Black History)',
      desc: 'Visit the first free African town in the Americas and get a FREE Private Black History Walking Tour led by Edgar Verbel.',
      btn: 'Book Palenque Tour',
      url: '/?book=true',
    },
  },
  'street-food': {
    es: {
      title: 'Cartagena Street Food Tour',
      desc: 'Prueba arepa de huevo, empanadas, patacón con queso, ceviche cartagenero, frutas tropicales y dulces típicos.',
      btn: 'Reservar Street Food Tour',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'Cartagena Street Food Tour',
      desc: 'Taste arepa de huevo, empanadas, patacón with cheese, Cartagena-style ceviche, tropical fruits, and artisan sweets.',
      btn: 'Book Street Food Tour',
      url: '/?book=true',
    },
  },
  'city-tour': {
    es: {
      title: 'City Tour Cartagena en Vehículo con A/C',
      desc: 'Castillo San Felipe, Convento de La Popa, Zapatos Viejos y caminata guiada por el Centro Histórico.',
      btn: 'Reservar City Tour',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'Cartagena City Tour (A/C Vehicle)',
      desc: 'San Felipe Fortress, La Popa Convent, Old Shoes monument, and a guided walk through the Historic Center.',
      btn: 'Book City Tour',
      url: '/?book=true',
    },
  },
  cruceros: {
    es: {
      title: 'Tour para Pasajeros de Cruceros (4 Horas)',
      desc: 'Recogida y regreso directo a la Terminal de Cruceros de Manga, transporte con A/C, Castillo San Felipe y Centro Histórico.',
      btn: 'Ver Tour de Cruceros',
      url: '/tours/es/tour-cruceros-cartagena.html',
    },
    en: {
      title: 'Cruise Passengers 4-Hour Shore Tour',
      desc: 'Direct pick-up & drop-off at Manga Cruise Terminal, A/C transport, San Felipe Fortress, and Walled City walking tour.',
      btn: 'View Cruise Tour',
      url: '/tours/en/tour-cruceros-cartagena.html',
    },
  },
  tambores: {
    es: {
      title: 'Entre Murallas y Tambores Walking Tour',
      desc: 'Gastronomía típica, música folclórica afrocaribeña en vivo e interacción con maestro de tambores en el Centro Histórico.',
      btn: 'Reservar Experiencia',
      url: '/index-es.html?book=true',
    },
    en: {
      title: 'Between Walls and Drums Walking Tour',
      desc: 'Local tastings, live Afro-Caribbean folkloric music show, and interactive drumming session in the Historic Center.',
      btn: 'Book Experience',
      url: '/?book=true',
    },
  },
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/\n/g, ' ');
}

function formatDate(isoDate, lang) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function estimateReadingMinutes(blocks) {
  if (!Array.isArray(blocks)) return 2;
  let words = 0;
  for (const block of blocks) {
    if (block && block._type === 'block' && Array.isArray(block.children)) {
      for (const child of block.children) {
        if (child && typeof child.text === 'string') {
          words += child.text.trim().split(/\s+/).filter(Boolean).length;
        }
      }
    }
  }
  return Math.max(1, Math.round(words / 200));
}

function renderSpans(children, markDefs) {
  if (!Array.isArray(children)) return '';
  const defs = Array.isArray(markDefs) ? markDefs : [];

  return children
    .map((child) => {
      if (!child || child._type !== 'span') return '';
      let text = escapeHtml(child.text || '').replace(/\n/g, '<br>');
      const marks = Array.isArray(child.marks) ? child.marks : [];

      for (const mark of marks) {
        if (mark === 'strong') {
          text = `<strong>${text}</strong>`;
        } else if (mark === 'em') {
          text = `<em>${text}</em>`;
        } else if (mark === 'underline') {
          text = `<u>${text}</u>`;
        } else if (mark === 'code') {
          text = `<code>${text}</code>`;
        } else {
          const def = defs.find((d) => d._key === mark);
          if (def && def._type === 'link' && def.href) {
            const href = escapeAttr(def.href);
            const isExternal = /^https?:\/\//i.test(def.href) && !def.href.includes('freewalkingtourcartagena.com');
            const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
            text = `<a href="${href}"${attrs}>${text}</a>`;
          }
        }
      }
      return text;
    })
    .join('');
}

function renderPortableText(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  const html = [];
  let currentListType = null;

  const closeList = () => {
    if (currentListType) {
      html.push(currentListType === 'number' ? '</ol>' : '</ul>');
      currentListType = null;
    }
  };

  for (const block of blocks) {
    if (!block) continue;

    if (block._type === 'image' && block.url) {
      closeList();
      const src = escapeAttr(`${block.url}?w=1200&auto=format&q=85`);
      const alt = escapeAttr(block.alt || block.caption || 'Free Tour Cartagena');
      const caption = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '';
      html.push(`<figure class="blog-figure"><img src="${src}" alt="${alt}" loading="lazy" decoding="async">${caption}</figure>`);
      continue;
    }

    if (block._type !== 'block') continue;

    const inner = renderSpans(block.children, block.markDefs);
    if (!inner.trim()) continue;

    if (block.listItem) {
      const listType = block.listItem === 'number' ? 'number' : 'bullet';
      if (currentListType !== listType) {
        closeList();
        html.push(listType === 'number' ? '<ol>' : '<ul>');
        currentListType = listType;
      }
      html.push(`<li>${inner}</li>`);
      continue;
    }

    closeList();

    switch (block.style) {
      case 'h2':
        html.push(`<h2>${inner}</h2>`);
        break;
      case 'h3':
        html.push(`<h3>${inner}</h3>`);
        break;
      case 'h4':
        html.push(`<h4>${inner}</h4>`);
        break;
      case 'blockquote':
        html.push(`<blockquote>${inner}</blockquote>`);
        break;
      default:
        html.push(`<p>${inner}</p>`);
        break;
    }
  }

  closeList();
  return html.join('\n');
}

function renderHeader(lang) {
  const isEs = lang === 'es';
  const homeUrl = isEs ? '/index-es.html' : '/';
  const bookUrl = isEs ? '/index-es.html?book=true' : '/?book=true';
  const planUrl = isEs ? '/planifica-tu-viaje.html' : '/plan-your-trip.html';
  const altHome = isEs ? '/' : '/index-es.html';
  const flagImg = isEs ? '/images/us-flag.png' : '/images/co-flag.png';
  const flagAlt = isEs ? 'English' : 'Español';

  return `
    <header class="header" id="header">
      <div class="nav-container">
        <a href="${homeUrl}" class="logo">
          <span class="logo-img-wrapper">
            <img src="/images/free-tour-ctg.-col-2.png" alt="Free Tour Cartagena Logo" class="logo-img" decoding="async">
          </span>
        </a>
        <nav class="navbar" id="navbar">
          <ul class="nav-list" style="align-items: center;">
            <li><a href="${homeUrl}" class="nav-link">${isEs ? 'Inicio' : 'Home'}</a></li>
            <li><a href="${homeUrl}#tours" class="nav-link">Tours</a></li>
            <li><a href="/blog" class="nav-link" style="font-weight: 700; color: var(--primary-color);">Blog</a></li>
            <li><a href="${planUrl}" class="nav-link">${isEs ? 'Planifica tu Viaje' : 'Plan Your Trip'}</a></li>
            <li><a href="${homeUrl}#contact" class="nav-link">${isEs ? 'Contacto' : 'Contact'}</a></li>
          </ul>
          <div class="nav-actions" style="display: flex; gap: 1rem; align-items: center;">
            <a href="${altHome}" class="lang-toggle desktop-lang" title="${flagAlt}" style="display: flex; align-items: center;">
              <img src="${flagImg}" alt="${flagAlt}" style="width:28px; height:20px; object-fit:cover; border-radius:3px;" decoding="async">
            </a>
            <a href="${bookUrl}" class="btn btn-primary nav-btn" style="margin:0; text-decoration:none; display:inline-block;">${isEs ? 'Reservar ahora' : 'Book Now'}</a>
          </div>
        </nav>
        <button class="hamburger" id="hamburger" aria-label="${isEs ? 'Abrir menú' : 'Open menu'}">
          <span class="bar"></span>
          <span class="bar"></span>
          <span class="bar"></span>
        </button>
      </div>
    </header>`;
}

function renderFooter(lang) {
  const isEs = lang === 'es';
  const tourLang = isEs ? 'es' : 'en';
  return `
    <footer class="footer">
      <div class="container footer-grid">
        <div class="footer-col">
          <h3><span class="logo-accent">FreeTour</span> CTG</h3>
          <p>${
            isEs
              ? 'Tu mejor opción para descubrir Cartagena caminando con los guías oficiales de sombrilla amarilla.'
              : 'Your premier choice to discover Cartagena on foot with passionate local yellow umbrella guides.'
          }</p>
        </div>
        <div class="footer-col">
          <h4>${isEs ? 'Tours Principales' : 'Featured Tours'}</h4>
          <ul>
            <li><a href="/tours/${tourLang}/free-walking-tour-cartagena.html">Free Walking Tour Cartagena</a></li>
            <li><a href="/tours/${tourLang}/tour-ciudad-amurallada.html">Tour Ciudad Amurallada</a></li>
            <li><a href="/tours/${tourLang}/tour-getsemani-murales.html">Tour Getsemaní Murales</a></li>
            <li><a href="/tours/${tourLang}/tour-san-basilio-de-palenque.html">Tour San Basilio de Palenque</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>${isEs ? 'Blog y Guías' : 'Blog & Guides'}</h4>
          <ul>
            <li><a href="/blog">Blog Free Tour Cartagena</a></li>
            <li><a href="/guias/${tourLang}/conoce-a-edgar.html">${isEs ? 'Conoce a Edgar' : 'Meet Edgar'}</a></li>
            <li><a href="/guias/${tourLang}/que-hacer-en-cartagena-en-un-dia.html">${isEs ? 'Cartagena en 1 Día' : 'Cartagena in 1 Day'}</a></li>
            <li><a href="/guias/${tourLang}/seguridad-en-cartagena.html">${isEs ? 'Seguridad en Cartagena' : 'Cartagena Safety Advice'}</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom text-center">
        <p>&copy; 2026 Free Tour Cartagena. ${isEs ? 'Todos los derechos reservados.' : 'All rights reserved.'}</p>
      </div>
    </footer>
    <a href="https://wa.me/573007884863" class="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
      <img src="/images/whatsapp.jpg" alt="WhatsApp" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;" loading="lazy" decoding="async">
    </a>
    <script>
      (function () {
        var btn = document.getElementById('hamburger');
        var nav = document.getElementById('navbar');
        if (btn && nav) {
          btn.addEventListener('click', function () {
            btn.classList.toggle('active');
            nav.classList.toggle('active');
          });
        }
      })();
    </script>`;
}

const BLOG_CSS = `
  <style>
    .blog-hero {
      background: linear-gradient(rgba(10, 25, 47, 0.8), rgba(10, 25, 47, 0.85)), url('/images/portada.jpg') center/cover no-repeat;
      color: #fff;
      padding: 135px 20px 65px;
      text-align: center;
    }
    .blog-hero h1 {
      font-family: 'Montserrat', sans-serif;
      font-size: clamp(2rem, 4.5vw, 3.1rem);
      font-weight: 900;
      margin: 0.75rem auto 1rem;
      max-width: 900px;
      line-height: 1.18;
      color: #fff;
    }
    .blog-hero p {
      max-width: 720px;
      margin: 0 auto;
      font-size: 1.12rem;
      color: #e5e7eb;
      line-height: 1.65;
    }
    .blog-badge {
      display: inline-block;
      background: #ffcc00;
      color: #14213d;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }
    .blog-meta-bar {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
      margin-top: 1.25rem;
      font-size: 0.92rem;
      color: #cbd5e1;
    }
    .blog-container {
      max-width: 1140px;
      margin: 0 auto;
      padding: 3rem 1.25rem 4.5rem;
    }
    .blog-filters {
      display: flex;
      gap: 0.65rem;
      flex-wrap: wrap;
      justify-content: center;
      margin-bottom: 2.5rem;
    }
    .blog-filter-btn {
      border: 2px solid #e2e8f0;
      background: #fff;
      color: #14213d;
      padding: 0.55rem 1.2rem;
      border-radius: 999px;
      font-family: 'Montserrat', sans-serif;
      font-weight: 700;
      font-size: 0.88rem;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .blog-filter-btn:hover,
    .blog-filter-btn.active {
      background: #006eb6;
      border-color: #006eb6;
      color: #fff;
    }
    .blog-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      gap: 2rem;
    }
    .blog-card {
      background: #fff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 8px 28px rgba(10, 25, 47, 0.08);
      display: flex;
      flex-direction: column;
      text-decoration: none;
      color: inherit;
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .blog-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 14px 36px rgba(10, 25, 47, 0.14);
    }
    .blog-card-img {
      position: relative;
      height: 215px;
      overflow: hidden;
      background: #14213d;
    }
    .blog-card-img img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .blog-card-lang {
      position: absolute;
      top: 12px;
      right: 12px;
      background: rgba(20, 33, 61, 0.88);
      color: #ffcc00;
      font-size: 0.72rem;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .blog-card-body {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .blog-card-cat {
      font-size: 0.76rem;
      font-weight: 800;
      color: #006eb6;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 0.45rem;
    }
    .blog-card-body h2 {
      font-family: 'Montserrat', sans-serif;
      font-size: 1.22rem;
      font-weight: 800;
      color: #14213d;
      margin: 0 0 0.7rem;
      line-height: 1.35;
    }
    .blog-card-body p {
      font-size: 0.95rem;
      color: #475569;
      line-height: 1.6;
      margin: 0 0 1.25rem;
      flex: 1;
    }
    .blog-card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.85rem;
      color: #64748b;
      border-top: 1px solid #f1f5f9;
      padding-top: 0.9rem;
    }
    .blog-card-read {
      color: #006eb6;
      font-weight: 700;
    }
    .blog-article-wrap {
      max-width: 820px;
      margin: 0 auto;
      padding: 2.5rem 1.25rem 4.5rem;
    }
    .blog-cover {
      width: 100%;
      max-height: 460px;
      object-fit: cover;
      border-radius: 16px;
      margin-bottom: 2.25rem;
      box-shadow: 0 12px 32px rgba(10, 25, 47, 0.14);
    }
    .blog-content {
      font-size: 1.08rem;
      line-height: 1.85;
      color: #1e293b;
    }
    .blog-content h2 {
      font-family: 'Montserrat', sans-serif;
      font-size: 1.65rem;
      font-weight: 800;
      color: #14213d;
      margin: 2.2rem 0 0.9rem;
    }
    .blog-content h3 {
      font-family: 'Montserrat', sans-serif;
      font-size: 1.3rem;
      font-weight: 700;
      color: #006eb6;
      margin: 1.8rem 0 0.7rem;
    }
    .blog-content p {
      margin-bottom: 1.25rem;
    }
    .blog-content ul, .blog-content ol {
      margin: 0 0 1.4rem 1.5rem;
    }
    .blog-content li {
      margin-bottom: 0.5rem;
    }
    .blog-content blockquote {
      border-left: 4px solid #ffcc00;
      background: #f8fafc;
      padding: 1.1rem 1.4rem;
      margin: 1.6rem 0;
      font-style: italic;
      color: #334155;
      border-radius: 0 10px 10px 0;
    }
    .blog-content a {
      color: #006eb6;
      font-weight: 600;
      text-decoration: underline;
    }
    .blog-figure {
      margin: 2rem 0;
      text-align: center;
    }
    .blog-figure img {
      width: 100%;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
    }
    .blog-figure figcaption {
      font-size: 0.88rem;
      color: #64748b;
      margin-top: 0.6rem;
    }
    .blog-cta-box {
      margin-top: 3rem;
      background: linear-gradient(135deg, #14213d 0%, #006eb6 100%);
      color: #fff;
      border-radius: 18px;
      padding: 2.2rem;
      text-align: center;
      box-shadow: 0 14px 36px rgba(0, 110, 182, 0.22);
    }
    .blog-cta-box h3 {
      font-family: 'Montserrat', sans-serif;
      font-size: 1.5rem;
      font-weight: 900;
      margin: 0 0 0.75rem;
      color: #ffcc00;
    }
    .blog-cta-box p {
      color: #f1f5f9;
      margin: 0 auto 1.5rem;
      max-width: 580px;
      line-height: 1.6;
    }
    .blog-cta-actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
    .blog-author-box {
      margin-top: 2.5rem;
      padding: 1.5rem;
      background: #f8fafc;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      display: flex;
      gap: 1.2rem;
      align-items: center;
    }
    .blog-author-box img {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      object-fit: cover;
      flex-shrink: 0;
    }
    .blog-empty {
      text-align: center;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 16px;
      padding: 2.5rem 1.5rem;
      margin-bottom: 3rem;
    }
    .blog-guides-section {
      margin-top: 3.5rem;
      padding-top: 2.5rem;
      border-top: 1px solid #e2e8f0;
    }
    .blog-guides-section h2 {
      font-family: 'Montserrat', sans-serif;
      font-size: 1.7rem;
      font-weight: 800;
      color: #14213d;
      text-align: center;
      margin-bottom: 1.8rem;
    }
    @media (max-width: 640px) {
      .blog-author-box { flex-direction: column; text-align: center; }
    }
  </style>`;

const TRACKING_HEAD = `
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtag/js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-MTH93W7H');</script>
    <!-- Microsoft Clarity -->
    <script type="text/javascript">
      (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "wdgn4gk2gu");
    </script>`;

function renderPostPage(post) {
  const lang = post.language === 'en' ? 'en' : 'es';
  const isEs = lang === 'es';
  const slug = post.slug;
  const canonicalUrl = `${SITE_URL}/blog/${slug}`;
  const imageUrl = post.mainImageUrl ? `${post.mainImageUrl}?w=1200&auto=format&q=85` : DEFAULT_IMAGE;
  const imageAlt = post.mainImageAlt || post.title;
  const author = post.author || 'Edgar Verbel — Free Tour Cartagena';
  const formattedDate = formatDate(post.publishedAt, lang);
  const readMins = estimateReadingMinutes(post.body);
  const bodyHtml = renderPortableText(post.body);
  const tourKey = post.recommendedTour && TOURS_CTA[post.recommendedTour] ? post.recommendedTour : 'free-walking-tour';
  const cta = TOURS_CTA[tourKey][lang];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || post.title,
    image: imageUrl,
    datePublished: post.publishedAt || new Date().toISOString(),
    author: {
      '@type': 'Person',
      name: author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Free Tour Cartagena',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/images/free-tour-ctg.-col-2.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(post.title)} | Blog Free Tour Cartagena</title>
  <meta name="description" content="${escapeAttr(post.excerpt || post.title)}">
  <link rel="canonical" href="${canonicalUrl}">

  <!-- Open Graph -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${escapeAttr(post.title)}">
  <meta property="og:description" content="${escapeAttr(post.excerpt || post.title)}">
  <meta property="og:image" content="${escapeAttr(imageUrl)}">
  <meta property="og:site_name" content="Free Tour Cartagena">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeAttr(post.title)}">
  <meta name="twitter:description" content="${escapeAttr(post.excerpt || post.title)}">
  <meta name="twitter:image" content="${escapeAttr(imageUrl)}">

  <link rel="icon" type="image/png" href="/images/free-tour-ctg.-col-2.png">
  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&family=Montserrat:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  ${BLOG_CSS}
  ${TRACKING_HEAD}
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  ${renderHeader(lang)}

  <section class="blog-hero">
    <span class="blog-badge">${escapeHtml(post.category || 'Blog')}</span>
    <h1>${escapeHtml(post.title)}</h1>
    <p>${escapeHtml(post.excerpt || '')}</p>
    <div class="blog-meta-bar">
      <span>${escapeHtml(author)}</span>
      ${formattedDate ? `<span>• ${escapeHtml(formattedDate)}</span>` : ''}
      <span>• ${readMins} ${isEs ? 'min de lectura' : 'min read'}</span>
    </div>
  </section>

  <main class="blog-article-wrap">
    <p style="margin-bottom: 1.5rem;">
      <a href="/blog" style="color: #006eb6; font-weight: 700; text-decoration: none;">&larr; ${isEs ? 'Volver al Blog' : 'Back to Blog'}</a>
    </p>
    ${post.mainImageUrl ? `<img class="blog-cover" src="${escapeAttr(imageUrl)}" alt="${escapeAttr(imageAlt)}" decoding="async">` : ''}

    <article class="blog-content">
      ${bodyHtml}
    </article>

    <section class="blog-cta-box">
      <h3>${escapeHtml(cta.title)}</h3>
      <p>${escapeHtml(cta.desc)}</p>
      <div class="blog-cta-actions">
        <a href="${cta.url}" class="btn btn-primary" style="background:#ffcc00; color:#14213d; font-weight:800; padding:0.9rem 2rem; border-radius:999px; text-decoration:none;">${escapeHtml(cta.btn)}</a>
        <a href="https://wa.me/573007884863" target="_blank" rel="noopener noreferrer" class="btn" style="background:#25D366; color:#fff; font-weight:800; padding:0.9rem 1.8rem; border-radius:999px; text-decoration:none;">WhatsApp</a>
      </div>
    </section>

    <div class="blog-author-box">
      <img src="/images/guias.jpg" alt="Free Tour Cartagena" loading="lazy" decoding="async">
      <div>
        <strong style="color:#14213d; font-size:1.05rem;">${escapeHtml(author)}</strong>
        <p style="margin:0.35rem 0 0; color:#475569; font-size:0.93rem; line-height:1.55;">
          ${
            isEs
              ? 'Guías locales certificados en Cartagena desde 2014. Reconocidos 10 años consecutivos con el Certificado de Excelencia de TripAdvisor.'
              : 'Certified local guides in Cartagena since 2014. Awarded 10 consecutive years with the TripAdvisor Certificate of Excellence.'
          }
        </p>
      </div>
    </div>
  </main>

  ${renderFooter(lang)}
</body>
</html>`;
}

function renderBlogIndex(posts) {
  const categories = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)));

  const cardsHtml =
    posts.length > 0
      ? `<div class="blog-grid" id="blog-grid">
          ${posts
            .map((post) => {
              const lang = post.language === 'en' ? 'en' : 'es';
              const img = post.mainImageUrl ? `${post.mainImageUrl}?w=700&auto=format&q=80` : '/images/old-city-5.jpg';
              const dateText = formatDate(post.publishedAt, lang);
              return `
                <a href="/blog/${encodeURIComponent(post.slug)}" class="blog-card" data-lang="${lang}" data-cat="${escapeAttr(post.category || '')}">
                  <div class="blog-card-img">
                    <img src="${escapeAttr(img)}" alt="${escapeAttr(post.mainImageAlt || post.title)}" loading="lazy" decoding="async">
                    <span class="blog-card-lang">${lang.toUpperCase()}</span>
                  </div>
                  <div class="blog-card-body">
                    <span class="blog-card-cat">${escapeHtml(post.category || 'Blog')}</span>
                    <h2>${escapeHtml(post.title)}</h2>
                    <p>${escapeHtml(post.excerpt || '')}</p>
                    <div class="blog-card-footer">
                      <span>${escapeHtml(dateText)}</span>
                      <span class="blog-card-read">${lang === 'en' ? 'Read more →' : 'Leer artículo →'}</span>
                    </div>
                  </div>
                </a>`;
            })
            .join('\n')}
        </div>`
      : `<div class="blog-empty">
          <h2 style="font-family:'Montserrat',sans-serif; color:#14213d; margin-bottom:0.6rem;">Próximamente nuevos artículos de nuestros guías locales</h2>
          <p style="color:#475569; max-width:580px; margin:0 auto;">Estamos preparando historias, secretos de la Ciudad Amurallada, gastronomía y consejos reales de Cartagena. Mientras tanto, explora nuestras guías esenciales abajo.</p>
        </div>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Blog de Cartagena | Guías, Historia y Consejos Locales — Free Tour Cartagena</title>
  <meta name="description" content="Artículos, historias y consejos locales escritos por los guías oficiales de Free Tour Cartagena. Qué hacer, qué comer, seguridad y secretos de la Ciudad Amurallada.">
  <link rel="canonical" href="${SITE_URL}/blog">

  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE_URL}/blog">
  <meta property="og:title" content="Blog Free Tour Cartagena | Historias y Consejos Locales">
  <meta property="og:description" content="Artículos, historias y consejos locales escritos por nuestros guías certificados en Cartagena de Indias.">
  <meta property="og:image" content="${DEFAULT_IMAGE}">

  <link rel="icon" type="image/png" href="/images/free-tour-ctg.-col-2.png">
  <link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&family=Montserrat:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  ${BLOG_CSS}
  ${TRACKING_HEAD}
</head>
<body>
  ${renderHeader('es')}

  <section class="blog-hero">
    <span class="blog-badge">Blog &amp; Guías Locales</span>
    <h1>Historias y Consejos de Cartagena</h1>
    <p>Artículos escritos por nuestros guías locales certificados desde 2014: historia viva, gastronomía, rutas y tips prácticos para disfrutar Cartagena como un local.</p>
  </section>

  <main class="blog-container">
    ${
      posts.length > 0
        ? `<div class="blog-filters" id="blog-filters">
            <button type="button" class="blog-filter-btn active" data-filter="all">Todos (${posts.length})</button>
            <button type="button" class="blog-filter-btn" data-filter="lang:es">Español</button>
            <button type="button" class="blog-filter-btn" data-filter="lang:en">English</button>
            ${categories
              .map(
                (cat) =>
                  `<button type="button" class="blog-filter-btn" data-filter="cat:${escapeAttr(cat)}">${escapeHtml(cat)}</button>`
              )
              .join('')}
          </div>`
        : ''
    }

    ${cardsHtml}

    <section class="blog-guides-section">
      <h2>Guías Esenciales de Cartagena</h2>
      <div class="blog-grid">
        <a href="/guias/es/que-hacer-en-cartagena-en-un-dia.html" class="blog-card">
          <div class="blog-card-img"><img src="/images/san-pedro.jpg" alt="Qué hacer en Cartagena en 1 día" loading="lazy" decoding="async"></div>
          <div class="blog-card-body">
            <span class="blog-card-cat">Itinerario 24h</span>
            <h2>Qué Hacer en Cartagena en 1 Día</h2>
            <p>El itinerario paso a paso para aprovechar tus 24 horas en la Ciudad Amurallada y Getsemaní.</p>
            <div class="blog-card-footer"><span>Guía oficial</span><span class="blog-card-read">Leer guía →</span></div>
          </div>
        </a>
        <a href="/guias/es/que-comer-en-cartagena.html" class="blog-card">
          <div class="blog-card-img"><img src="/images/food.jpg" alt="Qué comer en Cartagena" loading="lazy" decoding="async"></div>
          <div class="blog-card-body">
            <span class="blog-card-cat">Gastronomía</span>
            <h2>Qué Comer en Cartagena</h2>
            <p>Arepas de huevo, ceviche caribeño, frutas tropicales y los mejores sabores locales.</p>
            <div class="blog-card-footer"><span>Guía oficial</span><span class="blog-card-read">Leer guía →</span></div>
          </div>
        </a>
        <a href="/guias/es/seguridad-en-cartagena.html" class="blog-card">
          <div class="blog-card-img"><img src="/images/city-1.jpg" alt="Seguridad en Cartagena" loading="lazy" decoding="async"></div>
          <div class="blog-card-body">
            <span class="blog-card-cat">Consejos de Viaje</span>
            <h2>Seguridad y Tips Locales en Cartagena</h2>
            <p>Consejos honestos sobre barrios seguros, taxis, cambio de moneda y cómo evitar estafas.</p>
            <div class="blog-card-footer"><span>Guía oficial</span><span class="blog-card-read">Leer guía →</span></div>
          </div>
        </a>
      </div>
    </section>
  </main>

  <script>
    (function () {
      var btns = document.querySelectorAll('.blog-filter-btn');
      var cards = document.querySelectorAll('#blog-grid .blog-card');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          btns.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          var filter = btn.getAttribute('data-filter');
          cards.forEach(function (card) {
            if (filter === 'all') {
              card.style.display = 'flex';
            } else if (filter.indexOf('lang:') === 0) {
              card.style.display = card.getAttribute('data-lang') === filter.slice(5) ? 'flex' : 'none';
            } else if (filter.indexOf('cat:') === 0) {
              card.style.display = card.getAttribute('data-cat') === filter.slice(4) ? 'flex' : 'none';
            }
          });
        });
      });
    })();
  </script>

  ${renderFooter('es')}
</body>
</html>`;
}

function updateSitemap(posts) {
  if (!fs.existsSync(SITEMAP_PATH)) return;
  let xml = fs.readFileSync(SITEMAP_PATH, 'utf8');

  const today = new Date().toISOString().slice(0, 10);
  const entries = [
    `  <url>\n    <loc>${SITE_URL}/blog</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ...posts.map((p) => {
      const lastmod = p.publishedAt ? new Date(p.publishedAt).toISOString().slice(0, 10) : today;
      return `  <url>\n    <loc>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    }),
  ].join('\n');

  const block = `  <!-- BLOG POSTS START -->\n${entries}\n  <!-- BLOG POSTS END -->`;
  const markerRegex = /\s*<!-- BLOG POSTS START -->[\s\S]*?<!-- BLOG POSTS END -->/;

  if (markerRegex.test(xml)) {
    xml = xml.replace(markerRegex, `\n${block}`);
  } else {
    xml = xml.replace('</urlset>', `${block}\n</urlset>`);
  }

  fs.writeFileSync(SITEMAP_PATH, xml, 'utf8');
}

async function fetchSanityPosts() {
  if (!SANITY_PROJECT_ID || SANITY_PROJECT_ID === 'TU_PROJECT_ID_AQUI') {
    console.log('[blog] SANITY_PROJECT_ID no configurado aún; generando portada del blog sin artículos externos.');
    return [];
  }

  const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
    title,
    "slug": slug.current,
    language,
    category,
    publishedAt,
    author,
    excerpt,
    recommendedTour,
    "mainImageUrl": mainImage.asset->url,
    "mainImageAlt": mainImage.alt,
    body[] {
      ...,
      _type == "image" => {
        ...,
        "url": asset->url
      }
    }
  }`;

  const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?perspective=published&query=${encodeURIComponent(groq)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sanity API respondió con estado ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data.result) ? data.result : [];
}

async function main() {
  fs.mkdirSync(BLOG_DIR, { recursive: true });

  // Limpia artículos viejos generados para que si se borra uno en Sanity también desaparezca
  for (const file of fs.readdirSync(BLOG_DIR)) {
    if (file.endsWith('.html')) {
      fs.unlinkSync(path.join(BLOG_DIR, file));
    }
  }

  let posts = [];
  try {
    posts = await fetchSanityPosts();
  } catch (err) {
    console.warn(`[blog] Aviso al consultar Sanity: ${err.message}. Generando blog base.`);
  }

  for (const post of posts) {
    if (!post.slug || !post.title) continue;
    const safeSlug = String(post.slug).replace(/[^a-zA-Z0-9-_]/g, '');
    if (!safeSlug) continue;
    post.slug = safeSlug;
    fs.writeFileSync(path.join(BLOG_DIR, `${safeSlug}.html`), renderPostPage(post), 'utf8');
  }

  fs.writeFileSync(path.join(BLOG_DIR, 'index.html'), renderBlogIndex(posts), 'utf8');
  updateSitemap(posts);

  console.log(`[blog] Listo: ${posts.length} artículo(s) generado(s) en /blog/ y sitemap.xml actualizado.`);
}

main().catch((err) => {
  console.error('[blog] Error:', err);
  process.exit(1);
});
