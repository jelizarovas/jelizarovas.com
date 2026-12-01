import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { DockNavIcon } from './dock-icons';
import { GrGithub, GrLinkedin } from 'react-icons/gr';
import { HiOutlineBugAnt, HiOutlineWrenchScrewdriver } from 'react-icons/hi2';
import { MdConstruction } from 'react-icons/md';
import { FaAndroid, FaChrome, FaWindows } from 'react-icons/fa';
import {
  HiOutlineMoon,
  HiOutlineSun,
  HiArrowLeft,
  HiArrowRight,
  HiChevronDown,
  HiChevronRight,
  HiCheck,
  HiMail,
  HiOutlineBookOpen,
  HiOutlineAtSymbol,
  HiOutlineChatAlt2,
  HiOutlineDocumentText,
  HiOutlineExternalLink,
  HiOutlineHome,
  HiOutlineMail,
  HiOutlineOfficeBuilding,
  HiOutlinePaperAirplane,
  HiOutlinePhone,
  HiOutlinePencilAlt,
  HiOutlineClock,
  HiOutlineCalendar,
  HiOutlineCode,
  HiOutlineDuplicate,
  HiOutlineDesktopComputer,
  HiOutlineDeviceMobile,
  HiOutlineGlobeAlt,
  HiOutlineLightningBolt,
  HiOutlineMicrophone,
  HiOutlineSearch,
  HiOutlineSparkles,
  HiOutlineLightBulb,
  HiOutlinePuzzle,
  HiOutlineAcademicCap,
  HiOutlineTag,
  HiOutlineTruck,
  HiOutlineUser,
  HiOutlineViewGrid
} from 'react-icons/hi';
import portfolio from './api/site';
import { submitCareerRequest } from './career.js';
import {getTheme, subscribeTheme, toggleTheme} from './theme';
import ContactScene from './ContactScene';
import CharacterArt from './characters/CharacterArt';
import WwwzardIllustration from './characters/WwwzardIllustration';
import RichContent from './content/RichContent';
import wwwzardPlacement from './characters/wwwzard-placement.json';
import { contactActivity, contactCompletion } from './characters/usage';
import './contact-studio.css';
import RouteMotion from './motion/RouteMotion';
import {
  STORY_DATE_RANGES,
  STORY_SORTS,
  filterAndSortStories,
  normalizeStorySearch,
  visibleStoryPage
} from '../../../core/domain/story-catalog';

const STORY_CATEGORIES = portfolio.storyCategories;

const emptyRequest = { name: '', email: '', company: '', role: '', reason: '', website: '' };
const emptyContact = { name: '', contactInfo: '', company: '', message: '', website: '' };

const crumbSections = { projects: 'Projects', stories: 'Stories', contact: 'Contact' };
const siteSections = [
  { key: '', label: 'Home', to: '/', Icon: HiOutlineHome },
  { key: 'projects', label: 'Projects', to: '/projects', Icon: HiOutlineViewGrid },
  { key: 'stories', label: 'Stories', to: '/stories', Icon: HiOutlineBookOpen },
  { key: 'contact', label: 'Contact', to: '/contact', Icon: HiOutlineMail }
];

// Header trail: name > section > item, derived from the current path.
function useCrumbs() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const [section, slug] = pathname.split('/').filter(Boolean);
  const label = crumbSections[section];
  if (!label) return [];
  const crumbs = [{ label, to: `/${section}`, section, exact: !slug }];
  const item = slug && (section === 'projects'
    ? portfolio.projects.find(project => project.slug === slug)?.name
    : section === 'stories' ? portfolio.stories.find(story => story.slug === slug)?.title : null);
  if (item) crumbs.push({ label: item, detail: true });
  return crumbs;
}

// Copies a value without closing the menu; the icon turns into a check for a moment.
function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); } catch { /* clipboard blocked: leave the icon as is */ }
  };
  return <button type="button" className="contact-copy" onClick={copy} aria-label={copied ? `Copied ${label}` : `Copy ${label}`}>
    {copied ? <HiCheck aria-hidden="true" /> : <HiOutlineDuplicate aria-hidden="true" />}
  </button>;
}

function getContactMenuItems() {
  const { profile } = portfolio;
  const phone = profile.phone?.replace(/[^+\d]/g, '');
  const handle = url => url.replace(/\/+$/, '').split('/').pop();
  return [
    // The phone icon already says "call"; texting is a second button on the same row.
    phone && { href: `tel:${phone}`, Icon: HiOutlinePhone, label: profile.phone, ariaLabel: `Call ${profile.phone}`, sms: `sms:${phone}`, copy: profile.phone },
    profile.email && { href: `mailto:${profile.email}`, Icon: HiMail, label: profile.email, copy: profile.email },
    // The brand icon names the site, so only the handle is shown; copy gives the full URL.
    profile.github && { href: profile.github, Icon: GrGithub, label: handle(profile.github), ariaLabel: `GitHub: ${handle(profile.github)}`, external: true, copy: profile.github },
    profile.linkedin && { href: profile.linkedin, Icon: GrLinkedin, label: handle(profile.linkedin), ariaLabel: `LinkedIn: ${handle(profile.linkedin)}`, external: true, copy: profile.linkedin }
  ].filter(Boolean);
}

function ContactMenuList({ id, menuRef, className = 'crumb-menu contact-menu', label = 'Contact details', onClose }) {
  const items = getContactMenuItems();
  return <ul id={id} ref={menuRef} popover="auto" className={className} aria-label={label}>
    {items.map(({ href, Icon, label: itemLabel, ariaLabel, external, sms, copy }) => <li key={href} className="contact-menu-split">
      <a href={href} onClick={onClose} aria-label={ariaLabel} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        <Icon aria-hidden="true" /><span>{itemLabel}</span>
      </a>
      {sms && <a href={sms} onClick={onClose} className="contact-sms" aria-label={`Text ${itemLabel}`}><HiOutlineChatAlt2 aria-hidden="true" /><span>SMS</span></a>}
      {copy && <CopyButton value={copy} label={sms ? itemLabel : ariaLabel || itemLabel} />}
    </li>)}
  </ul>;
}

// Phones have no footer: the header's phone button opens the same contact details.
function ContactMenu() {
  const menuId = `contact-menu-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = menu.current;
    const onToggle = event => setOpen(event.newState === 'open');
    element?.addEventListener('toggle', onToggle);
    return () => element?.removeEventListener('toggle', onToggle);
  }, []);
  const close = () => { if (menu.current?.matches?.(':popover-open')) menu.current.hidePopover(); };
  return <>
    <button type="button" className="header-social contact-toggle" popoverTarget={menuId} aria-controls={menuId} aria-expanded={open} aria-label="Contact details">
      <HiOutlinePhone aria-hidden="true" className="contact-toggle-icon" /><HiChevronDown aria-hidden="true" className="contact-toggle-caret" />
    </button>
    <ContactMenuList id={menuId} menuRef={menu} onClose={close} />
  </>;
}

// Section crumb doubles as a switcher: a native popover listing every section.
function SectionSwitcher({ crumb }) {
  const menuId = `crumb-menu-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = menu.current;
    const onToggle = event => setOpen(event.newState === 'open');
    element?.addEventListener('toggle', onToggle);
    return () => element?.removeEventListener('toggle', onToggle);
  }, [crumb.exact]);
  const close = () => { if (menu.current?.matches?.(':popover-open')) menu.current.hidePopover(); };
  // Inside an item the crumb leads back to its list; on the list itself it switches sections.
  if (!crumb.exact) return <Link to={crumb.to} className="crumb-switch"><span>{crumb.label}</span></Link>;
  return <>
    <button type="button" className={`crumb-switch${crumb.exact ? ' is-current' : ''}`} popoverTarget={menuId} aria-controls={menuId} aria-expanded={open}>
      <span>{crumb.label}</span><HiChevronDown aria-hidden="true" />
    </button>
    <ul id={menuId} ref={menu} popover="auto" className="crumb-menu" aria-label="Site sections">
      {siteSections.map(({ key, label, to }) => {
        const current = key === crumb.section;
        return <li key={label}><Link to={to} onClick={close} aria-current={current && crumb.exact ? 'page' : undefined} className={current ? 'is-current' : undefined}>
          <DockNavIcon name={key || 'home'} /><span>{label}</span>{current && <HiCheck className="crumb-check" aria-hidden="true" />}
        </Link></li>;
      })}
    </ul>
  </>;
}

// Mobile category picker joined to the search box: the same popover menu as the section
// switcher (LotPro dropdown look), never the browser's native <select> list.
function FilterMenu({ label, value, options, onChange }) {
  const menuId = `filter-menu-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = menu.current;
    const onToggle = event => setOpen(event.newState === 'open');
    element?.addEventListener('toggle', onToggle);
    return () => element?.removeEventListener('toggle', onToggle);
  }, []);
  const current = options.find(option => option.id === value) || options[0];
  const choose = id => { onChange(id); if (menu.current?.matches?.(':popover-open')) menu.current.hidePopover(); };
  return <>
    <button type="button" className="project-filter-select" popoverTarget={menuId} aria-controls={menuId} aria-expanded={open} aria-label={`${label}: ${current.label}`}>
      <span>{current.label} <small>{current.count}</small></span>
      <HiChevronDown aria-hidden="true" />
    </button>
    <ul id={menuId} ref={menu} popover="auto" className="crumb-menu filter-menu" aria-label={label}>
      {options.map(({ id, label: name, count, icon: Icon }) => {
        const selected = id === value;
        return <li key={id}><button type="button" onClick={() => choose(id)} aria-pressed={selected} className={selected ? 'is-current' : undefined}>
          {Icon && <Icon aria-hidden="true" />}<span>{name}</span><small>{count}</small>{selected && <HiCheck className="crumb-check" aria-hidden="true" />}
        </button></li>;
      })}
    </ul>
  </>;
}

// Slide changed crumbs in from the side the user is moving toward.
function useCrumbDirection(crumbs) {
  const index = siteSections.findIndex(item => item.key === (crumbs[0]?.section || ''));
  const previous = useRef(null);
  const direction = previous.current === null || previous.current === index ? 0 : index > previous.current ? 1 : -1;
  useEffect(() => { previous.current = index; }, [index]);
  return direction;
}

// Keep the outgoing section label for one slide so old and new can move together.
function useCrumbTicker(label, direction) {
  const [state, setState] = useState({ label, leaving: null, direction: 1, count: 0 });
  if (state.label !== label) {
    // Only animate a swap between two sections; appearing or disappearing is handled by the list item.
    setState({ label, leaving: state.label && label ? state.label : null, direction: direction || 1, count: state.label && label ? state.count + 1 : state.count });
  }
  useEffect(() => {
    if (!state.leaving) return undefined;
    const timer = setTimeout(() => setState(current => ({ ...current, leaving: null })), 360);
    return () => clearTimeout(timer);
  }, [state.leaving, state.count]);
  return state;
}

// Remember a crumb that just disappeared long enough to animate it out.
function useExitingLabel(label) {
  const [exiting, setExiting] = useState(null);
  const previous = useRef(label);
  useLayoutEffect(() => {
    if (!label && previous.current) setExiting(previous.current);
    else if (label) setExiting(null);
    previous.current = label;
  }, [label]);
  useEffect(() => {
    if (!exiting) return undefined;
    const timer = setTimeout(() => setExiting(null), 320);
    return () => clearTimeout(timer);
  }, [exiting]);
  return label ? null : exiting;
}

// Fold the name to initials only when the trail would not fit with it written out.
// "Fits" is always judged as if the name were full (adding back whatever is folded
// and whatever the item title is cutting off), so folding never flips back and forth.
function useCompactBrand(markRef, trailKey) {
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const mark = markRef.current;
    if (!mark) return undefined;
    const list = mark.querySelector('ol');
    const measure = () => {
      const rests = [...mark.querySelectorAll('.brand-rest')];
      let folded = 0;
      for (const rest of rests) {
        rest.style.setProperty('--rest-width', `${rest.scrollWidth}px`);
        folded += rest.scrollWidth - rest.getBoundingClientRect().width;
      }
      const title = mark.querySelector('.crumb-detail .crumb-current');
      const titleCut = title ? Math.max(0, title.scrollWidth - title.clientWidth) : 0;
      // The list stretches to the bar, so measure its items' span rather than its own width.
      const items = [...list.children];
      const used = items.length ? items.at(-1).getBoundingClientRect().right - items[0].getBoundingClientRect().left : 0;
      setCompact(used + folded + titleCut > mark.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(mark);
    // The section crumb swaps over ~0.35s; measure again once it has settled, and after fonts load.
    const settle = setTimeout(measure, 420);
    document.fonts?.ready.then(measure);
    return () => { observer.disconnect(); clearTimeout(settle); };
  }, [markRef, trailKey]);
  return compact;
}

// The header floats over the top of the scroll area. A page banner marked
// [data-merge-header] reaches up behind it, so header and banner read as one card;
// "mobile" merges only on phones. While the banner is under the header the header
// is transparent (data-surface="banner"), and on phones its crumbs make room for the
// banner's art ([data-merge-art]); once the banner scrolls away it turns solid again.
function useSharedPageHeader(headerRef) {
  const pathname = useRouterState({ select: state => state.location.pathname });
  useLayoutEffect(() => {
    const header = headerRef.current, shell = header?.closest('.site-shell');
    const scroller = shell?.querySelector('.site-scroll'), page = scroller?.querySelector('.route-page');
    if (!header || !scroller || !page) return undefined;
    const phone = matchMedia('(max-width: 767px)');
    let frame = 0;
    // Write only on change: these resize the header, which the observer below watches.
    const set = (name, value) => { if (shell.style.getPropertyValue(name) !== value) shell.style.setProperty(name, value); };
    const measure = () => {
      set('--header-h', `${header.offsetHeight}px`);
      set('--scrollbar-w', `${scroller.offsetWidth - scroller.clientWidth}px`);
    };
    const update = () => {
      frame = 0;
      const banner = page.querySelector('[data-merge-header]');
      const merged = banner && (banner.dataset.mergeHeader !== 'mobile' || phone.matches);
      const headerBox = header.getBoundingClientRect();
      // Shared only at the top: as soon as the page scrolls, the header is solid again, so
      // the card never slides behind see-through nav text.
      const over = merged && scroller.scrollTop <= 2 && banner.getBoundingClientRect().bottom > headerBox.bottom + 4;
      header.dataset.surface = over ? 'banner' : 'page';
      const art = over && phone.matches ? banner.querySelector('[data-merge-art]') : null;
      // Measured against the page, not the viewport: during a route change the page is still
      // sliding in (translateX), and a viewport reading would push the crumbs off screen.
      let inset = art ? art.getBoundingClientRect().right - page.getBoundingClientRect().left + scroller.getBoundingClientRect().left - headerBox.left : 0;
      // On narrow phones, keep the crumbs clear of the buttons: they may overlap his hat instead.
      const items = art ? header.querySelectorAll('.brand-mark > ol > li:not(.crumb-exit)') : [];
      const socials = header.querySelector('.brand-socials');
      if (items.length && socials) {
        const crumbs = items[items.length - 1].getBoundingClientRect().right - items[0].getBoundingClientRect().left;
        const bar = getComputedStyle(header.querySelector('.brand-bar'));
        const room = header.clientWidth - parseFloat(bar.paddingRight) - parseFloat(bar.columnGap || 0) - socials.offsetWidth - crumbs - 6;
        inset = Math.min(inset, room);
      }
      header.style.setProperty('--merge-inset', `${Math.max(0, inset)}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(() => requestAnimationFrame(() => { measure(); schedule(); }));
    resize.observe(header); resize.observe(scroller);
    const content = new MutationObserver(schedule);
    content.observe(page, { childList: true }); // page swaps only; scenes mutate every frame
    // The crumbs change width as the name folds to "AJ" and labels swap; the inset follows.
    const crumbs = new ResizeObserver(schedule), watchCrumbs = () => {
      crumbs.disconnect();
      header.querySelectorAll('.brand-mark > ol > li').forEach(item => crumbs.observe(item));
    };
    const crumbList = header.querySelector('.brand-mark > ol'), crumbItems = new MutationObserver(watchCrumbs);
    if (crumbList) crumbItems.observe(crumbList, { childList: true });
    watchCrumbs();
    scroller.addEventListener('scroll', schedule, { passive: true });
    phone.addEventListener('change', schedule);
    measure(); update();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); content.disconnect(); crumbs.disconnect(); crumbItems.disconnect();
      scroller.removeEventListener('scroll', schedule); phone.removeEventListener('change', schedule);
    };
  }, [headerRef, pathname]);
}

function BrandHeader() {
  const { profile } = portfolio;
  const crumbs = useCrumbs();
  const direction = useCrumbDirection(crumbs);
  const [section, detail] = crumbs;
  const ticker = useCrumbTicker(section?.label, direction);
  const exitingSection = useExitingLabel(section?.label);
  const exitingDetail = useExitingLabel(detail?.label);
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');
  const markRef = useRef(null), headerRef = useRef(null);
  const compact = useCompactBrand(markRef, `${section?.label}|${detail?.label}`);
  useSharedPageHeader(headerRef);
  const words = profile.displayName.split(/\s+/);
  return <>
    <header className="site-header" ref={headerRef}>
      <div className="brand-bar">
        <nav className="brand-mark" aria-label="Breadcrumb" ref={markRef} data-compact={compact ? 'true' : undefined}>
          <ol>
            <li><Link to="/" className="brand-name" aria-label={profile.displayName}>
              {/* Each word keeps its initial; the rest folds away, so the name animates into "AJ". */}
              {words.map((word, index) => <React.Fragment key={index}>
                <span className="brand-initial" aria-hidden="true">{word[0]}</span>
                <span className="brand-rest" aria-hidden="true">{word.slice(1)}{index < words.length - 1 ? ' ' : ''}</span>
              </React.Fragment>)}
            </Link></li>
            {section && <li key="section" data-enter="" className={section.exact ? 'crumb-section is-index' : 'crumb-section'}>
              <HiChevronRight className="crumb-separator" aria-hidden="true" />
              <span className={`crumb-ticker crumb-ticker-${ticker.direction < 0 ? 'down' : 'up'}`}>
                {ticker.leaving && <span className="crumb-ticker-out" aria-hidden="true"><span className="crumb-switch">{ticker.leaving}<HiChevronDown /></span></span>}
                <span className={ticker.count ? 'crumb-ticker-in' : undefined} key={ticker.count}><SectionSwitcher crumb={section} /></span>
              </span>
            </li>}
            {exitingSection && <li key="section-exit" className="crumb-exit" aria-hidden="true">
              <HiChevronRight className="crumb-separator" />
              <span className="crumb-switch">{exitingSection}<HiChevronDown /></span>
            </li>}
            {detail && <li key={detail.label} className="crumb-detail" data-enter="">
              <HiChevronRight className="crumb-separator" aria-hidden="true" />
              <span className="crumb-current" aria-current="page">{detail.label}</span>
            </li>}
            {exitingDetail && <li key="detail-exit" className="crumb-detail crumb-exit" aria-hidden="true">
              <HiChevronRight className="crumb-separator" />
              <span className="crumb-current">{exitingDetail}</span>
            </li>}
          </ol>
        </nav>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: 'is-active' }}><DockNavIcon name="home" /><span>Home</span></Link>
          <Link to="/projects" activeProps={{ className: 'is-active' }}><DockNavIcon name="projects" /><span>Projects</span></Link>
          <Link to="/stories" activeProps={{ className: 'is-active' }}><DockNavIcon name="stories" /><span>Stories</span></Link>
          <Link to="/contact" activeProps={{ className: 'is-active' }}><DockNavIcon name="contact" /><span>Contact</span></Link>
        </nav>
        <div className="brand-socials flex items-center gap-1.5">
          <button type="button" className="header-social theme-toggle" onClick={toggleTheme} aria-label="Dark mode" aria-pressed={theme === 'dark'}>{theme === 'dark' ? <HiOutlineSun aria-hidden="true" /> : <HiOutlineMoon aria-hidden="true" />}</button>
          <ContactMenu />
        </div>
      </div>
    </header>
  </>;
}

// Contact channels live in the footer so the header stays navigation-only.
const profileHandle = url => url.replace(/\/+$/, '').split('/').pop();

// A footer contact link: click opens it; press and hold (~0.5s) copies the value
// instead, the icon turning into a check for a moment. The click that ends a
// long press is swallowed so the link doesn't also open.
function FooterContact({ href, Icon, label, ariaLabel, copy, external }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0), held = useRef(false);
  useEffect(() => {
    if (!copied) return undefined;
    const reset = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(reset);
  }, [copied]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = event => {
    if (event.button !== 0) return;
    held.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      held.current = true;
      try { await navigator.clipboard.writeText(copy); setCopied(true); } catch { /* clipboard blocked */ }
    }, 500);
  };
  const cancel = () => clearTimeout(timer.current);
  const ShownIcon = copied ? HiCheck : Icon;
  return <li>
    <a href={href} aria-label={ariaLabel} data-copied={copied ? 'true' : undefined}
      onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onContextMenu={event => { if (held.current) event.preventDefault(); }}
      onClick={event => { if (held.current) { event.preventDefault(); held.current = false; } }}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      <ShownIcon aria-hidden="true" /><span>{label}</span>
    </a>
  </li>;
}

// Pinned below the scroll area on wide screens; at the end of the content on phones.
function SiteFooter({ placement }) {
  const { profile } = portfolio;
  const phone = profile.phone?.replace(/[^+\d]/g, '');
  return <footer className={`site-footer site-footer-${placement}`}>
    <div className="site-footer-inner">
      <p className="site-footer-copy">© {new Date().getFullYear()} <Link to="/">jelizarovas.com</Link></p>
      <ul className="site-footer-links" aria-label="Contact details (press and hold to copy)">
        {profile.email && <FooterContact href={`mailto:${profile.email}`} Icon={HiMail} label={profile.email} copy={profile.email} />}
        {phone && <FooterContact href={`tel:${phone}`} Icon={HiOutlinePhone} label={profile.phone} ariaLabel={`Call ${profile.phone}`} copy={profile.phone} />}
        {/* The brand icon names the site, so only the handle is shown; holding copies the full URL. */}
        {profile.github && <FooterContact href={profile.github} Icon={GrGithub} label={profileHandle(profile.github)} ariaLabel={`GitHub: ${profileHandle(profile.github)}`} copy={profile.github} external />}
        {profile.linkedin && <FooterContact href={profile.linkedin} Icon={GrLinkedin} label={profileHandle(profile.linkedin)} ariaLabel={`LinkedIn: ${profileHandle(profile.linkedin)}`} copy={profile.linkedin} external />}
      </ul>
    </div>
  </footer>;
}

// LotPro's dock rule: scrolling down 3rem from where the direction last changed hides
// the pill, scrolling up 1rem shows it, and near the top/bottom or on short pages it always shows.
const DOCK_HIDE_DOWN = 48, DOCK_SHOW_UP = 16, DOCK_BOTTOM_THRESHOLD = 24, DOCK_MIN_SCROLL = 160;
function nextDockHide(state, rawY, maxScroll = Infinity) {
  const safeMax = Math.max(0, maxScroll);
  const y = Number.isFinite(safeMax) ? Math.max(0, Math.min(rawY, safeMax)) : Math.max(0, rawY);
  const last = state.last ?? y;
  if (safeMax < DOCK_MIN_SCROLL || y <= DOCK_SHOW_UP || y >= safeMax - DOCK_BOTTOM_THRESHOLD) {
    return { hidden: false, anchor: y, last: y };
  }
  const goingDown = y > last, goingUp = y < last;
  const wasDown = last >= state.anchor;
  const anchor = (goingDown && !wasDown) || (goingUp && wasDown) ? last : state.anchor;
  if (!state.hidden && y - anchor >= DOCK_HIDE_DOWN) return { hidden: true, anchor: y, last: y };
  if (state.hidden && anchor - y >= DOCK_SHOW_UP) return { hidden: false, anchor: y, last: y };
  return { hidden: state.hidden, anchor, last: y };
}

function useDockHidden() {
  const [hidden, setHidden] = useState(false);
  const pathname = useRouterState({ select: state => state.location.pathname });
  useEffect(() => { setHidden(false); }, [pathname]);
  useEffect(() => {
    const scroller = document.querySelector('.site-scroll');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!scroller) return undefined;
    let maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    let state = { hidden: false, anchor: scroller.scrollTop, last: scroller.scrollTop };
    const sync = () => {
      // Reduced motion: the dock never slides away.
      state = reduced.matches
        ? { hidden: false, anchor: scroller.scrollTop, last: scroller.scrollTop }
        : nextDockHide(state, scroller.scrollTop, maxScroll);
      setHidden(state.hidden);
    };
    const refreshBounds = () => {
      maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      sync();
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshBounds) : null;
    observer?.observe(scroller);
    const content = scroller.firstElementChild;
    if (content) observer?.observe(content);
    scroller.addEventListener('scroll', sync, { passive: true });
    reduced.addEventListener?.('change', sync);
    refreshBounds();
    return () => {
      observer?.disconnect();
      scroller.removeEventListener('scroll', sync);
      reduced.removeEventListener?.('change', sync);
    };
  }, [pathname]);
  return hidden;
}

function MobileNav() {
  const itemClass = 'mobile-nav-item';
  const hidden = useDockHidden();
  const [focused, setFocused] = useState(false);
  // Keyboard focus inside keeps it shown, so tabbing never lands on an off-screen link.
  return <nav className="mobile-nav md:hidden" aria-label="Primary navigation" data-hidden={hidden && !focused ? 'true' : undefined}
    onFocus={event => setFocused(event.target.matches(':focus-visible'))} onBlur={() => setFocused(false)}>
    <Link to="/" className={itemClass} activeOptions={{ exact: true }} activeProps={{ className: `${itemClass} is-active` }}><DockNavIcon name="home" /><span>Home</span></Link>
    <Link to="/projects" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><DockNavIcon name="projects" /><span>Projects</span></Link>
    <Link to="/stories" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><DockNavIcon name="stories" /><span>Stories</span></Link>
    <Link to="/contact" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><DockNavIcon name="contact" /><span>Contact</span></Link>
  </nav>;
}

export function PortfolioLayout() {
  return <div className="site-shell flex h-svh flex-col overflow-hidden bg-white text-slate-950"><RouteMotion /><BrandHeader /><div className="site-scroll flex min-h-0 flex-1 flex-col overflow-y-auto" data-scroll-restoration-id="portfolio"><div className="route-page" data-page-motion=""><Outlet /></div></div><SiteFooter placement="pinned" /><MobileNav />{import.meta.env.DEV && <TuneSwitch />}</div>;
}

function WWWzard({ compact = false }) {
  return <WwwzardIllustration compact={compact} />;
}

// Dev server only: a "Place Wwwzard" switch (bottom-right) turns on the placement tuner:
// scroll to resize, drag to move, Save writes wwwzard-placement.json. `?tune` also works.
const PlacementTuner = import.meta.env.DEV ? React.lazy(() => import('./characters/PlacementTuner')) : null;
const tuneKey = 'wwwzard-tune';
const readTuning = () => { try { return localStorage.getItem(tuneKey) === '1'; } catch { return false; } };
const subscribeTuning = callback => { window.addEventListener('wwwzard-tune', callback); return () => window.removeEventListener('wwwzard-tune', callback); };
function setTuning(on) {
  try { localStorage.setItem(tuneKey, on ? '1' : ''); } catch {}
  window.dispatchEvent(new Event('wwwzard-tune'));
}
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const flag = new URLSearchParams(window.location.search).get('tune');
  if (flag !== null) try { localStorage.setItem(tuneKey, flag === '0' ? '' : '1'); } catch {}
}
const useTuning = () => useSyncExternalStore(subscribeTuning, readTuning, () => false);

function TuneSwitch() {
  const on = useTuning();
  return <button type="button" className={`tune-switch${on ? ' is-on' : ''}`} onClick={() => setTuning(!on)} aria-pressed={on}>
    {on ? 'Done placing' : 'Place Wwwzard'}
  </button>;
}

function SectionWWWzard({ section }) {
  const box = useRef(null);
  const tuning = import.meta.env.DEV && useTuning();
  const placement = wwwzardPlacement[section];
  // Size (width) and offset (x right, y down) per breakpoint, in rem, from wwwzard-placement.json.
  const style = placement ? {
    '--ww-dw': `${placement.desktop.width}rem`, '--ww-dx': `${placement.desktop.x}rem`, '--ww-dy': `${placement.desktop.y}rem`,
    '--ww-mw': `${placement.mobile.width}rem`, '--ww-mx': `${placement.mobile.x}rem`, '--ww-my': `${placement.mobile.y}rem`
  } : undefined;
  return <div ref={box} className={`section-wwwzard section-wwwzard-${section}`} style={style} role="img" aria-label={`${section} wwwzard illustration`}>
    <CharacterArt scene={section} />
    {tuning && placement && <React.Suspense fallback={null}><PlacementTuner section={section} placement={placement} targetRef={box} /></React.Suspense>}
  </div>;
}
const projectVisualIcons = {
  archive: HiOutlineDuplicate,
  audio: HiOutlineMicrophone,
  auto: HiOutlineTruck,
  browser: HiOutlineGlobeAlt,
  career: HiOutlineDocumentText,
  desktop: HiOutlineDesktopComputer,
  family: HiOutlineHome,
  learning: HiOutlineBookOpen,
  logistics: HiOutlineTruck,
  mobile: HiOutlineDeviceMobile,
  moving: HiOutlineTruck,
  network: HiOutlineGlobeAlt,
  operations: HiOutlineOfficeBuilding,
  portfolio: HiOutlineViewGrid,
  queue: HiOutlineClock,
  service: HiOutlineTag,
  software: HiOutlineCode,
  tooling: HiOutlineCode,
  web: HiOutlineGlobeAlt,
  writing: HiOutlinePencilAlt
};

const projectVisualColors = {
  archive: '#64748b', audio: '#db2777', auto: '#2563eb', browser: '#7c3aed', career: '#c026d3',
  desktop: '#0891b2', family: '#ea580c', learning: '#64748b', logistics: '#0f766e', lotpro: '#6d28d9',
  mobile: '#16a34a', moving: '#dc2626', network: '#0284c7', operations: '#6366f1', portfolio: '#9333ea',
  queue: '#ca8a04', service: '#0d9488', software: '#7c3aed', tooling: '#4f46e5', venpro: '#0f766e', web: '#db2777', writing: '#be123c'
};

const projectCoverImages = {
  lotpro: '/images/projects/lotpro-v1.webp',
  venpro: '/images/projects/venpro-v1.webp',
  desktop: '/images/stories/swivel-rotation-v1.webp',
  career: '/images/stories/career-reference-v1.webp',
  browser: '/images/stories/companion-context-v1.webp',
  mobile: '/images/stories/phone-pairing-v1.webp',
  audio: '/images/stories/local-transcriber-v1.webp',
  queue: '/images/stories/queue-ticket-v1.webp',
  family: '/images/stories/kids-touch-v1.webp'
};

const projectArtFocus = {
  lotpro: { pos: '50% 42%' },
  venpro: { pos: '48% 30%' },
  desktop: { y: '-48%' },
  career: { y: '-48%' },
  browser: { y: '-48%' },
  mobile: { y: '-52%' },
  audio: { y: '-50%' },
  queue: { y: '-48%' },
  family: { y: '-48%' }
};

function ProjectVisual({ project, large = false }) {
  const Icon = projectVisualIcons[project.visualKey] || HiOutlineLightningBolt;
  const coverImage = project.coverImage || projectCoverImages[project.visualKey];
  const fullBleed = project.visualKey === 'lotpro' || project.visualKey === 'venpro';
  const focus = projectArtFocus[project.visualKey] || {};
  return <div
    className={`project-visual${large ? ' project-visual-large' : ''}${coverImage ? ' has-art' : ' is-fallback'}${fullBleed ? ' is-bleed' : ''}`}
    style={{
      '--project-color': projectVisualColors[project.visualKey] || '#7c3aed',
      ...(coverImage ? { '--art': `url("${coverImage}")` } : {}),
      ...(focus.pos ? { '--art-pos': focus.pos } : {}),
      ...(focus.y ? { '--art-y': focus.y } : {})
    }}
    aria-hidden="true"
  >
    {coverImage ? <img src={coverImage} alt="" loading="lazy" decoding="async" /> : <Icon />}
  </div>;
}

// Favicons taken from each project's own website or repository (128px WebP, or the original SVG).
const projectIconImages = {
  'coles-handyman': '/images/projects/icons/coles-handyman-v1.webp',
  formhassle: '/images/projects/icons/formhassle-v1.webp',
  'hair-by-margo': '/images/projects/icons/hair-by-margo-v1.webp',
  'kids-games': '/images/projects/icons/kids-games-v1.svg',
  'leaf-autos': '/images/projects/icons/leaf-autos-v1.webp',
  'legacy-portfolio': '/images/projects/icons/legacy-portfolio-v1.webp',
  lotpro: '/images/projects/icons/lotpro-v1.webp',
  'niemen-glass': '/images/projects/icons/niemen-glass-v1.webp',
  rao: '/images/projects/icons/rao-v1.webp',
  swivel: '/images/projects/icons/swivel-v1.svg',
  ukis: '/images/projects/icons/ukis-v1.webp',
  venpro: '/images/projects/icons/venpro-v1.webp',
  'venpro-join': '/images/projects/icons/venpro-join-v1.webp'
};

// Until Ukis carries an explicit flag, "in active development" is read from the status
// ("Active private product", "Public early-stage project", …).
const isInActiveDevelopment = project => /\b(active|early-stage|in development|beta)\b/i.test(project.status || '');

// Platforms beside the website globe, read from the tech stack.
const PLATFORM_INDICATORS = [
  { key: 'windows', label: 'Windows app', Icon: FaWindows, match: /^windows$/i },
  { key: 'android', label: 'Android app', Icon: FaAndroid, match: /^android$/i },
  { key: 'chrome', label: 'Chrome extension', Icon: FaChrome, match: /^chrome extensions?$/i }
];
const projectPlatforms = project => PLATFORM_INDICATORS.filter(({ match }) => (project.techStack || []).some(tech => match.test(tech)));

// The project's own icon or favicon: `iconImage` from Ukis (a site-hosted /images/... path)
// wins, then the favicon above; otherwise the project's visual icon on its colour.
function ProjectIcon({ project }) {
  const Icon = projectVisualIcons[project.visualKey] || HiOutlineLightningBolt;
  const image = project.iconImage || projectIconImages[project.slug];
  return <span className={`project-icon${image ? ' has-image' : ''}`} style={{ '--project-color': projectVisualColors[project.visualKey] || '#7c3aed' }} aria-hidden="true">
    {image ? <img src={image} alt="" decoding="async" /> : <Icon />}
  </span>;
}

const storyCategoryColors = {
  features: '#7c3aed',
  ideas: '#d97706',
  solutions: '#059669',
  fixes: '#dc2626',
  tooling: '#2563eb',
  insights: '#db2777'
};

const storyCategoryIcons = {
  features: HiOutlineSparkles,
  ideas: HiOutlineLightBulb,
  solutions: HiOutlinePuzzle,
  fixes: HiOutlineBugAnt,
  tooling: HiOutlineWrenchScrewdriver,
  insights: HiOutlineAcademicCap
};

// Cards show the icon alone (label for screen readers and on hover); the story page adds the label.
function StoryCategoryChip({ category, label, withLabel = false }) {
  const Icon = storyCategoryIcons[category] || HiOutlineBookOpen;
  return <span
    className={`project-tech-chip story-cat-chip is-${category}${withLabel ? '' : ' is-icon-chip'}`}
    {...(withLabel ? {} : { role: 'img', 'aria-label': label, title: label })}
  >
    <Icon aria-hidden="true" />
    {withLabel && <span>{label}</span>}
  </span>;
}

const storyArtFocus = {
  'moving-phone-pairing-behind-https': { y: '-52%' },
  'the-duplicate-export-that-needed-a-ci-check': { y: '-50%' },
  'teaching-a-local-transcriber-the-words-from-work': { y: '-50%' },
  'turning-a-vin-list-into-a-recall-loop': { y: '-49%' },
  'connected-products-should-not-share-a-database': { y: '-48%' }
};

function StoryVisual({ story }) {
  const focus = storyArtFocus[story.slug] || {};
  return <div
    className={`story-thumbnail story-category-${story.category}${story.coverImage ? ' has-art' : ' is-fallback'}`}
    style={{
      '--story-color': storyCategoryColors[story.category] || '#7c3aed',
      ...(story.coverImage ? { '--art': `url("${story.coverImage}")` } : {}),
      ...(focus.y ? { '--art-y': focus.y } : {})
    }}
    aria-hidden="true"
  >
    {story.coverImage ? <img src={story.coverImage} alt="" loading="lazy" decoding="async" /> : <HiOutlineBookOpen aria-hidden="true" />}
  </div>;
}

function PageIntro({ section, title, children }) {
  return <section className="page-intro"><SectionWWWzard section={section} /><div><h1>{title}</h1>{children && <div className="page-intro-copy">{children}</div>}</div></section>;
}

export function HomePage() {
  return <main className="home-screen flex flex-1">
    <section className="mobile-home md:hidden">
      <div className="mobile-hero-full">
        <WWWzard compact />
        <div>
          <h1>{portfolio.profile.homeHeadline}</h1>
          <p>{portfolio.profile.homeIntroduction}</p>
        </div>
        <div className="mobile-hero-actions"><Link to="/projects"><span>See my projects</span> <HiArrowRight /></Link><Link to="/stories"><span>Read the stories</span> <HiArrowRight /></Link></div>
      </div>
    </section>
    <section className="desktop-home-hero mx-auto hidden w-full max-w-6xl flex-1 items-center gap-12 px-5 md:grid md:grid-cols-[0.9fr_1.1fr] lg:px-8">
      <div className="grid place-items-center">
        <WWWzard />
      </div>
      <div>
        <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-tight lg:text-6xl">{portfolio.profile.homeHeadline}</h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-700">{portfolio.profile.homeIntroduction}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/projects" className="inline-flex h-12 items-center gap-2 bg-slate-950 px-5 text-base font-black text-white hover:bg-violet-700"><span>See my projects</span> <HiArrowRight /></Link><Link to="/stories" className="hero-secondary inline-flex h-12 items-center gap-2 px-5 text-base font-black"><span>Read the stories</span> <HiArrowRight /></Link></div>
      </div>
    </section>
  </main>;
}

const PROJECT_FILTERS = [
  { id: 'featured', label: 'Featured' },
  { id: 'live', label: 'Products' },
  { id: 'opensource', label: 'Open source' },
  { id: 'all', label: 'All' }
];

export function ProjectsPage() {
  const [filter, setFilter] = useState('featured');
  const [query, setQuery] = useState('');
  const allProjects = portfolio.projects;
  const featuredCount = useMemo(() => allProjects.filter(p => !p.inventoryOnly).length, [allProjects]);
  const archiveCount = allProjects.length - featuredCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProjects.filter(project => {
      if (filter === 'featured' && project.inventoryOnly) return false;
      if (filter === 'live') {
        const s = (project.status || '').toLowerCase();
        if (!s.includes('live') && !s.includes('working') && !s.includes('active')) return false;
      }
      if (filter === 'opensource' && !project.repo) return false;
      if (!q) return true;
      const haystack = [project.name, project.tagline, project.shortDescription, project.status, project.language, ...(project.techStack || [])]
        .filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [allProjects, filter, query]);

  const counts = useMemo(() => ({
    featured: featuredCount,
    live: allProjects.filter(p => {
      const s = (p.status || '').toLowerCase();
      return s.includes('live') || s.includes('working') || s.includes('active');
    }).length,
    opensource: allProjects.filter(p => Boolean(p.repo)).length,
    all: allProjects.length
  }), [allProjects, featuredCount]);

  return <main className="compact-page projects-page mx-auto w-full max-w-6xl flex-1">
    <section className="page-intro projects-intro" data-merge-header="">
      <div className="projects-intro-character" data-merge-art="">
        <SectionWWWzard section="projects" />
      </div>
      <div className="projects-intro-main min-w-0">
        <h1 className="projects-intro-title">Projects</h1>
        <div className="project-toolbar" aria-label="Filter projects">
          <div className="project-filter-pills" role="tablist" aria-label="Project categories">
            {PROJECT_FILTERS.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={`project-filter-pill${filter === item.id ? ' is-active' : ''}`}
                onClick={() => setFilter(item.id)}
              >
                <span>{item.label}</span>
                <small>{counts[item.id]}</small>
              </button>
            ))}
          </div>
          {/* On mobile the pills collapse into this group: search with the category picker on its right. */}
          <div className="project-search-group">
            <label className="project-search-box">
              <HiOutlineSearch aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search projects or tech…"
                aria-label="Search projects"
              />
            </label>
            <FilterMenu label="Project category" value={filter} onChange={setFilter}
              options={PROJECT_FILTERS.map(item => ({ id: item.id, label: item.label, count: counts[item.id] }))} />
          </div>
        </div>
      </div>
    </section>
    <div className="compact-content compact-project-grid">
      {filtered.map(project => {
        const favicon = project.iconImage || projectIconImages[project.slug];
        const building = isInActiveDevelopment(project);
        const platforms = projectPlatforms(project);
        // One two-line blurb under the title: what it is, carried straight into the hook.
        const blurb = [project.tagline, project.shortDescription]
          .filter((text, index, all) => text && all.indexOf(text) === index)
          .map(text => text.trim().replace(/[.!?]?$/, match => match || '.'))
          .join(' ');
        return (
          <article
            key={project.id}
            className={`compact-project-card${project.inventoryOnly ? ' is-archive-row' : ''}`}
          >
            <ProjectVisual project={project} />
            <div className="project-card-body min-w-0">
              <div className="project-card-title">
                {favicon && <img className="project-card-favicon" src={favicon} alt="" loading="lazy" decoding="async" />}
                <h2>
                  <Link
                    to="/projects/$projectSlug"
                    params={{ projectSlug: project.slug }}
                    className="project-card-link"
                  >
                    {project.name}
                  </Link>
                </h2>
                <span className="project-card-indicators">
                  {project.url && (
                    <a href={project.url} target="_blank" rel="noreferrer" className="project-card-indicator" aria-label={`${project.name} website`} title="Website">
                      <HiOutlineGlobeAlt aria-hidden="true" />
                    </a>
                  )}
                  {platforms.map(({ key, label, Icon }) => (
                    <span key={key} className="project-card-indicator" role="img" aria-label={label} title={label}>
                      <Icon aria-hidden="true" />
                    </span>
                  ))}
                  {building && (
                    <span className="project-card-indicator is-building" role="img" aria-label="In active development" title="In active development">
                      <MdConstruction aria-hidden="true" />
                    </span>
                  )}
                  {project.repo && (
                    <a href={project.repo} target="_blank" rel="noreferrer" className="project-card-indicator" aria-label={`${project.name} source on GitHub`} title="Source">
                      <GrGithub aria-hidden="true" />
                    </a>
                  )}
                  <HiArrowRight className="project-card-arrow" aria-hidden="true" />
                </span>
              </div>
              <p className="compact-project-summary">{blurb}</p>
            </div>
          </article>
        );
      })}
    </div>
    {filtered.length === 0 && (
      <div className="story-empty">
        <HiOutlineSearch />
        <h2>No projects match "{query}".</h2>
        <button type="button" onClick={() => { setQuery(''); setFilter('all'); }}>Show all {allProjects.length} projects</button>
      </div>
    )}
    {filter === 'featured' && !query && archiveCount > 0 && (
      <div className="project-archive-cta">
        <button type="button" onClick={() => setFilter('all')}>
          <span>Browse all {archiveCount} indexed archive repositories</span>
          <HiArrowRight aria-hidden="true" />
        </button>
      </div>
    )}
  </main>;
}

export function ProjectCaseStudyPage({ project }) {
  const caseStudy = project.caseStudy || {};
  return <main className="case-study-page mx-auto w-full max-w-6xl flex-1">
    <section className="case-hero">
      <ProjectVisual project={project} large />
      <div className="case-hero-copy min-w-0">
        <div className="case-hero-title"><ProjectIcon project={project} /><h1>{project.name}</h1></div>
        {project.shortDescription && <p className="case-hero-deck">{project.shortDescription}</p>}
        <div className="case-hero-meta">
          {project.status && <span className="project-tech-chip"><HiOutlineLightningBolt aria-hidden="true" /><span>{project.status}</span></span>}
          {project.updatedAt && <span className="project-tech-chip"><HiOutlineCalendar aria-hidden="true" /><time dateTime={project.updatedAt}>{new Date(`${project.updatedAt}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time></span>}
          {project.url && <a href={project.url} target="_blank" rel="noreferrer" className="project-tech-chip"><HiOutlineGlobeAlt aria-hidden="true" /><span>Website</span><HiOutlineExternalLink aria-hidden="true" /></a>}
          {project.repo && <a href={project.repo} target="_blank" rel="noreferrer" className="project-tech-chip is-source-chip"><GrGithub aria-hidden="true" /><span>Source</span><HiOutlineExternalLink aria-hidden="true" /></a>}
        </div>
      </div>
    </section>
    <article className="case-study-content">
      <section><h2>The problem</h2><p>{caseStudy.problem || caseStudy.summary}</p></section>
      <section><h2>What I built</h2><p>{caseStudy.solution || caseStudy.summary}</p></section>
      {caseStudy.highlights?.length > 0 && <section className="case-wide"><h2>What it handles</h2><ul>{caseStudy.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul></section>}
      {caseStudy.contentHtml && <section className="case-wide case-body"><RichContent className="story-content-html" html={caseStudy.contentHtml} context={project.name} /></section>}
      {project.proof && <section className="case-result case-wide"><h2>Result</h2><strong>{project.proof.metric.value}</strong><p>{project.proof.description}</p></section>}
      <section className="case-facts case-wide"><h2>Project details</h2><dl><div><dt>Role</dt><dd>{project.role}</dd></div><div><dt>Access</dt><dd>{project.visibility === 'private' ? 'Private source' : 'Public source'}</dd></div><div><dt>Built with</dt><dd>{project.techStack?.join(', ') || project.language || 'Web'}</dd></div>{project.updatedAt && <div><dt>Last reviewed work</dt><dd>{new Date(`${project.updatedAt}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</dd></div>}</dl></section>
    </article>
  </main>;
}

function ResumeRequestForm() {
  const [form, setForm] = useState(emptyRequest);
  const [state, setState] = useState({ saving: false, error: '', requestId: '' });
  const submit = async event => {
    event.preventDefault(); setState({ saving: true, error: '', requestId: '' });
    try {
      const result = await submitCareerRequest('resume', form);
      setState({ saving: false, error: '', requestId: result.requestId }); setForm(emptyRequest);
    } catch (error) { setState({ saving: false, error: error.message || 'Your request could not be submitted.', requestId: '' }); }
  };
  const field = (key, label, props = {}) => <label><span className="mb-1.5 block text-base font-black uppercase tracking-[0.14em] text-slate-500">{label}</span><input {...props} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} className="h-11 w-full border border-slate-300 bg-white px-3 text-base outline-none focus:border-violet-500" /></label>;
  return <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
    {field('name', 'Your name', { required: true, autoComplete: 'name' })}{field('email', 'Work email', { required: true, type: 'email', autoComplete: 'email' })}{field('company', 'Company', { required: true, autoComplete: 'organization' })}
    <label><span className="mb-1.5 block text-base font-black uppercase tracking-[0.14em] text-slate-500">Role or opening</span><input required value={form.role} onChange={event => setForm({ ...form, role: event.target.value })} className="h-11 w-full border border-slate-300 bg-white px-3 text-base outline-none focus:border-violet-500" placeholder="Job title or posting link" /><span className="mt-1.5 block text-base leading-5 text-slate-500">I tailor the résumé to the role, so a title or job link helps me send the right version.</span></label>
    <label className="md:col-span-2"><span className="mb-1.5 block text-base font-black uppercase tracking-[0.14em] text-slate-500">Any note you want to leave me?</span><textarea maxLength="1200" value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} className="min-h-28 w-full border border-slate-300 bg-white p-3 text-base leading-6 outline-none focus:border-violet-500" placeholder="Optional" /></label>
    <input aria-hidden="true" tabIndex="-1" autoComplete="off" value={form.website} onChange={event => setForm({ ...form, website: event.target.value })} className="hidden" />
    {state.error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-base text-red-800 md:col-span-2">{state.error}</p>}{state.requestId && <p className="border border-emerald-200 bg-emerald-50 p-3 text-base text-emerald-900 md:col-span-2">Request received. I will review it and send a private link with a separate reference number.</p>}
    <button disabled={state.saving} className="h-12 bg-slate-950 px-5 text-base font-black uppercase tracking-wide text-white hover:bg-violet-700 disabled:opacity-60 md:col-span-2"><span>{state.saving ? 'Sending request…' : 'Request résumé'}</span></button>
  </form>;
}

export function ResumeRequestPage() {
  return <main className="border-b border-slate-200 bg-slate-50"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-20"><div><HiOutlineDocumentText className="h-10 w-10 text-violet-600" /><p className="mt-6 text-base font-black uppercase tracking-[0.18em] text-violet-700">Résumé requests</p><h1 className="mt-2 text-4xl font-black tracking-tight">Need a copy?</h1><p className="mt-5 max-w-md leading-7 text-slate-600">I keep my résumé off the public web. Send me the role and I will share a private link with the version that fits it best.</p><Link to="/projects" className="mt-7 inline-flex items-center gap-2 text-base font-black text-violet-700">See my project work <HiArrowRight /></Link></div><ResumeRequestForm /></div></main>;
}

function formatStoryDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function StoriesPage({ search: incomingSearch, onSearchChange }) {
  const search = normalizeStorySearch(incomingSearch, STORY_CATEGORIES);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const sentinel = useRef(null);

  const categoryCounts = useMemo(() => {
    const counts = { all: portfolio.stories.length };
    for (const category of STORY_CATEGORIES) {
      counts[category.id] = portfolio.stories.filter(story => story.category === category.id).length;
    }
    return counts;
  }, []);

  const filteredStories = useMemo(() => {
    const base = filterAndSortStories(portfolio.stories, search, new Date(), STORY_CATEGORIES);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(story => {
      const categoryLabel = STORY_CATEGORIES.find(c => c.id === story.category)?.label || story.category;
      const haystack = [story.title, story.summary, categoryLabel, ...(story.sourceLinks || []).map(l => l.label)]
        .filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [search.category, search.range, search.sort, query]);

  const visibleStories = visibleStoryPage(filteredStories, page, 12);
  const hasMore = visibleStories.length < filteredStories.length;

  useEffect(() => setPage(1), [search.category, search.range, search.sort, query]);
  useEffect(() => {
    if (!hasMore || !sentinel.current || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setPage(current => current + 1);
    }, { rootMargin: '240px 0px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, filteredStories.length]);

  const updateSearch = patch => onSearchChange({ ...search, ...patch });
  const toggleSort = () => updateSearch({ sort: search.sort === 'oldest' ? 'newest' : 'oldest' });

  return <main className="compact-page stories-page mx-auto w-full max-w-6xl flex-1">
    <section className="page-intro projects-intro stories-intro" data-merge-header="">
      <div className="projects-intro-character" data-merge-art="">
        <SectionWWWzard section="stories" />
      </div>
      <div className="projects-intro-main min-w-0">
        <h1 className="projects-intro-title">Stories</h1>
        <div className="project-toolbar" aria-label="Filter stories">
          <div className="project-filter-pills" role="tablist" aria-label="Story categories">
            <button
              type="button"
              role="tab"
              aria-selected={search.category === 'all'}
              className={`project-filter-pill${search.category === 'all' ? ' is-active' : ''}`}
              onClick={() => updateSearch({ category: 'all' })}
            >
              <span>All</span>
              <small>{categoryCounts.all}</small>
            </button>
            {STORY_CATEGORIES.filter(category => categoryCounts[category.id] > 0).map(category => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={search.category === category.id}
                className={`project-filter-pill${search.category === category.id ? ' is-active' : ''}`}
                onClick={() => updateSearch({ category: category.id })}
              >
                <span>{category.label}</span>
                <small>{categoryCounts[category.id]}</small>
              </button>
            ))}
          </div>
          <div className="story-toolbar-right">
            <button
              type="button"
              className="story-sort-pill"
              onClick={toggleSort}
              aria-label={`Sort order: ${search.sort === 'oldest' ? 'Oldest first' : 'Newest first'}`}
            >
              <HiOutlineClock aria-hidden="true" />
              <span>{search.sort === 'oldest' ? 'Oldest' : 'Newest'}</span>
            </button>
            {/* On mobile the pills collapse into the category picker on the search's right. */}
            <div className="project-search-group">
              <label className="project-search-box">
                <HiOutlineSearch aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search stories…"
                  aria-label="Search stories"
                />
              </label>
              <FilterMenu label="Story category" value={search.category} onChange={category => updateSearch({ category })}
                options={[{ id: 'all', label: 'All', count: categoryCounts.all },
                  ...STORY_CATEGORIES.filter(category => categoryCounts[category.id] > 0).map(category => ({ id: category.id, label: category.label, count: categoryCounts[category.id], icon: storyCategoryIcons[category.id] }))]} />
            </div>
          </div>
        </div>
      </div>
    </section>
    <div className="compact-content compact-story-grid">
      {visibleStories.map(story => {
        const categoryLabel = STORY_CATEGORIES.find(category => category.id === story.category)?.label || story.category;
        const formattedDate = formatStoryDate(story.publishedAt);
        const primarySource = story.sourceLinks?.[0];
        return (
          <article key={story.id} className="compact-story-card">
            <StoryVisual story={story} />
            <div className="project-card-body min-w-0">
              <h2>
                <Link
                  to="/stories/$storySlug"
                  params={{ storySlug: story.slug }}
                  className="project-card-link"
                >
                  {story.title}
                </Link>
              </h2>
              <p className="compact-project-summary">{story.summary}</p>
              <div className="project-tech-row">
                <StoryCategoryChip category={story.category} label={categoryLabel} />
                {formattedDate && <span className="project-tech-chip">{formattedDate}</span>}
                {story.readingMinutes && <span className="project-tech-chip">{story.readingMinutes} min</span>}
                {primarySource && (
                  <a href={primarySource.url} target="_blank" rel="noreferrer" className="project-tech-chip is-source-chip">
                    <GrGithub aria-hidden="true" />
                    <span>Source</span>
                  </a>
                )}
              </div>
            </div>
            <HiArrowRight className="project-card-arrow" aria-hidden="true" />
          </article>
        );
      })}
    </div>
    {filteredStories.length === 0 && (
      <div className="story-empty">
        <HiOutlineSearch />
        <h2>{query ? `No stories match "${query}".` : 'No stories match those filters.'}</h2>
        <button type="button" onClick={() => { setQuery(''); onSearchChange({ category: 'all', range: 'all', sort: 'newest' }); }}>Show every story</button>
      </div>
    )}
    <div ref={sentinel} className="story-sentinel" aria-hidden="true" />
    {hasMore && (
      <div className="project-archive-cta">
        <button type="button" onClick={() => setPage(current => current + 1)}>
          <span>Load more stories</span>
          <HiArrowRight aria-hidden="true" />
        </button>
      </div>
    )}
  </main>;
}

export function StoryPage({ story }) {
  const category = STORY_CATEGORIES.find(item => item.id === story.category);
  return <main className="story-page mx-auto w-full max-w-6xl flex-1">
    <section className="story-hero">
      <StoryVisual story={story} />
      <div className="story-hero-copy min-w-0">
        <h1>{story.title}</h1>
        <div className="story-hero-meta">
          <StoryCategoryChip category={story.category} label={category?.label || story.category} withLabel />
          <span className="project-tech-chip"><HiOutlineCalendar aria-hidden="true" /><time dateTime={story.publishedAt}>{formatStoryDate(story.publishedAt)}</time></span>
          <span className="project-tech-chip"><HiOutlineClock aria-hidden="true" /><span>{story.readingMinutes || 4} min read</span></span>
          {story.sourceLinks?.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="project-tech-chip is-source-chip">
            <GrGithub aria-hidden="true" /><span>{source.label || 'Source'}</span><HiOutlineExternalLink aria-hidden="true" />
          </a>)}
        </div>
      </div>
    </section>
    <article className="story-article">
      <p className="story-deck">{story.summary}</p>
      <RichContent className="story-content-html" html={story.contentHtml} context={story.title} />
      <Link to="/stories" className="story-end-link"><HiArrowLeft />Back to all stories</Link>
    </article>
  </main>;
}

function ContactForm({ onActivity, onComplete, restart }) {
  const [form, setForm] = useState(emptyContact);
  const [state, setState] = useState({ saving: false, error: '', sent: false });
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef();
  useEffect(() => () => clearTimeout(typingTimer.current), []);
  useEffect(() => {
    onActivity(contactActivity(state.saving ? 'sending' : state.error ? 'error' : state.sent ? 'sent' : 'idle', typing, contactCompletion(form)));
  }, [state, typing, form, onActivity]);
  useEffect(() => {
    if (!restart) return;
    clearTimeout(typingTimer.current); setTyping(false);
    setForm({ ...restart.values }); setState({ saving: false, error: '', sent: false });
  }, [restart]);
  const stopTyping = () => { clearTimeout(typingTimer.current); setTyping(false); };
  const noteInput = event => {
    if (event.target.tabIndex === -1) return;
    clearTimeout(typingTimer.current);
    setTyping(true);
    setState(current => current.saving ? current : { saving: false, error: '', sent: false });
    typingTimer.current = setTimeout(() => setTyping(false), 450);
  };
  const update = key => event => setForm({ ...form, [key]: event.target.value });
  const submit = async event => {
    event.preventDefault(); if (state.saving) return;
    const submitted = { ...form };
    stopTyping(); setState({ saving: true, error: '', sent: false });
    try {
      await submitCareerRequest('contact', submitted);
      setState({ saving: false, error: '', sent: true }); onComplete(submitted);
    } catch (error) { setState({ saving: false, error: error.message || 'Your message could not be sent.', sent: false }); }
  };
  const inputClass = 'contact-field w-full bg-transparent pr-3 text-base outline-none';
  return <form onSubmit={submit} onInvalid={()=>setState(current=>current.saving?current:{saving:false,error:"Please complete the required fields.",sent:false})} onInput={noteInput} onBlur={stopTyping} className="contact-form">
    <div className="contact-field-grid">
      <label><span className="form-label">Your name</span><span className="contact-control"><HiOutlineUser aria-hidden="true" /><input required autoComplete="name" value={form.name} onChange={update('name')} className={inputClass} placeholder="Your name" /></span></label>
      <label><span className="form-label">Contact info</span><span className="contact-control"><HiOutlineAtSymbol aria-hidden="true" /><input required autoComplete="email" value={form.contactInfo} onChange={update('contactInfo')} className={inputClass} placeholder="Email or phone" /></span></label>
      <label className="contact-field-company"><span className="form-label">Company <span className="contact-optional">optional</span></span><span className="contact-control"><HiOutlineOfficeBuilding aria-hidden="true" /><input autoComplete="organization" value={form.company} onChange={update('company')} className={inputClass} placeholder="Company name" /></span></label>
    </div>
    <label className="contact-message-wrap"><span className="form-label">Message</span><span className="contact-control contact-control-message"><HiOutlinePencilAlt aria-hidden="true" /><textarea required maxLength="3000" value={form.message} onChange={update('message')} className="contact-message w-full bg-transparent pr-3 pt-2 text-base leading-5 outline-none" placeholder="A role, a project, or a quick hello…" /></span></label>
    <input aria-hidden="true" tabIndex="-1" autoComplete="off" value={form.website} onChange={update('website')} className="hidden" />
    {state.error && <p role="alert" className="contact-alert">{state.error}</p>}
    {restart?.reviewing && <p className="contact-edit-note">Your previous message was sent. Changes will be sent as a new message.</p>}
    <button disabled={state.saving} className="contact-submit px-5 text-base font-black text-white disabled:opacity-60">{state.saving ? <span>Sending…</span> : <><span>{restart?.reviewing ? 'Send updated message' : 'Send message'}</span><HiOutlinePaperAirplane aria-hidden="true" /></>}</button>
  </form>;
}

function ContactOtherWays() {
  const popoverId = `contact-other-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = popoverRef.current;
    const onToggle = event => setOpen(event.newState === 'open');
    element?.addEventListener('toggle', onToggle);
    return () => element?.removeEventListener('toggle', onToggle);
  }, []);
  const close = () => { if (popoverRef.current?.matches?.(':popover-open')) popoverRef.current.hidePopover(); };
  if (!getContactMenuItems().length) return null;
  return <div className="contact-other-ways">
    <button
      type="button"
      className="contact-other-trigger"
      popoverTarget={popoverId}
      aria-controls={popoverId}
      aria-expanded={open}
    >
      Other ways to get in touch
    </button>
    <ContactMenuList
      id={popoverId}
      menuRef={popoverRef}
      className="crumb-menu contact-menu contact-other-popover"
      label="Other ways to get in touch"
      onClose={close}
    />
  </div>;
}

export function ContactPage() {
  const { profile } = portfolio;
  const phone = profile.phone?.replace(/[^+\d]/g, '');
  const directChannels = [
    profile.email && { href: `mailto:${profile.email}`, Icon: HiMail, label: profile.email, primary: true },
    phone && { href: `tel:${phone}`, Icon: HiOutlinePhone, label: profile.phone, ariaLabel: `Call ${profile.phone}`, tone: 'green' },
    profile.github && { href: profile.github, Icon: GrGithub, label: 'GitHub', ariaLabel: `GitHub: ${profileHandle(profile.github)}`, external: true },
    profile.linkedin && { href: profile.linkedin, Icon: GrLinkedin, label: 'LinkedIn', ariaLabel: `LinkedIn: ${profileHandle(profile.linkedin)}`, external: true }
  ].filter(Boolean);
  const [activity, setActivity] = useState('ready');
  const [complete, setComplete] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [restart, setRestart] = useState(null);
  const page = useRef(null), bubble = useRef(null), previous = useRef(null), movement = useRef(null);
  const rememberLayout = () => {
    previous.current = page.current?.querySelector('.contact-scene')?.getBoundingClientRect();
    movement.current?.cancel();
  };
  const finish = values => {
    rememberLayout(); setSubmitted({ ...values }); setComplete(true);
  };
  const compose = reviewing => {
    rememberLayout();
    page.current?.dispatchEvent(new Event('posecraft:compose'));
    setRestart({ values: reviewing ? { ...submitted } : { ...emptyContact }, reviewing });
    setComplete(false);
  };
  useLayoutEffect(() => {
    const element = page.current?.querySelector('.contact-scene'), before = previous.current;
    previous.current = null;
    if (element && before && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const after = element.getBoundingClientRect();
      movement.current = element.animate([
        { transformOrigin: '0 0', transform: `translate(${before.x-after.x}px,${before.y-after.y}px) scale(${before.width/after.width},${before.height/after.height})` },
        { transformOrigin: '0 0', transform: 'none' },
      ], { duration: 650, easing: 'cubic-bezier(.22,.8,.25,1)' });
    }
    if (before) {
      const target = complete ? bubble.current : page.current?.querySelector('input[autocomplete="name"]');
      target?.focus({ preventScroll: true });
      page.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return () => movement.current?.cancel();
  }, [complete]);
  return <main ref={page} className={`contact-page contact-studio mx-auto w-full max-w-6xl flex-1${complete ? ' is-complete' : ''}`}>
    <section className="contact-room" data-merge-header="mobile" aria-label={complete ? 'Message sent' : 'Contact'}>
      <div className="contact-introduction" hidden={complete}>
        <h1 id="contact-title">Contact</h1>
        <p>A role, an idea, or just hello.</p>
        {directChannels.length > 0 && (
          <div className="contact-channels" aria-label="Direct contact links">
            {directChannels.map(({ href, Icon, label, ariaLabel, external, primary, tone }) => (
              <a
                key={href}
                href={href}
                aria-label={ariaLabel}
                className={`contact-channel-chip${primary ? ' is-primary' : ''}${tone === 'green' ? ' is-green' : ''}`}
                {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
          </div>
        )}
      </div>
      <div ref={bubble} className="contact-speech" hidden={!complete} tabIndex={-1} role="status">Thanks, I'll review and reach out.</div>
      <ContactScene activity={activity} />
      <div className="contact-completion-actions" hidden={!complete}>
        <button type="button" onClick={() => compose(false)}><span>Send another one</span></button>
        <button type="button" onClick={() => compose(true)}><span>Review and edit sent one</span></button>
      </div>
    </section>
    <section className="contact-desk" aria-label="Send a message" inert={complete} aria-hidden={complete || undefined}>
      <ContactForm onActivity={setActivity} onComplete={finish} restart={restart} />
      <ContactOtherWays />
    </section>
  </main>;
}

export function NotFoundPage() {
  return <main className="mx-auto max-w-6xl px-5 py-24 text-center lg:px-8"><p className="text-base font-black uppercase tracking-[0.18em] text-violet-700">404</p><h1 className="mt-3 text-4xl font-black">I do not have a page here.</h1><Link to="/" className="mt-7 inline-flex items-center gap-2 font-black text-violet-700"><HiArrowLeft />Return home</Link></main>;
}
