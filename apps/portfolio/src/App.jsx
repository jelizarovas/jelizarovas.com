import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet } from '@tanstack/react-router';
import { GrGithub, GrLinkedin } from 'react-icons/gr';
import {
  HiArrowLeft,
  HiArrowRight,
  HiChevronDown,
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
  HiOutlineQuestionMarkCircle,
  HiOutlineClock,
  HiOutlineCode,
  HiOutlineDesktopComputer,
  HiOutlineDeviceMobile,
  HiOutlineGlobeAlt,
  HiOutlineLightningBolt,
  HiOutlineMicrophone,
  HiOutlineSearch,
  HiOutlineTag,
  HiOutlineTruck,
  HiOutlineUser,
  HiOutlineViewGrid
} from 'react-icons/hi';
import portfolio from './api/portfolio.json';
import {
  STORY_CATEGORIES,
  STORY_DATE_RANGES,
  STORY_SORTS,
  filterAndSortStories,
  normalizeStorySearch,
  visibleStoryPage
} from '../../../core/domain/story-catalog';

const emptyRequest = { name: '', email: '', company: '', role: '', reason: '', website: '' };
const emptyContact = { name: '', contactInfo: '', company: '', subject: '', message: '', website: '' };

function BrandHeader() {
  const { profile } = portfolio;
  return <>
    <header className="bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 md:h-auto md:py-4 lg:px-8">
        <Link to="/" className="leading-none">
          <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-white/75">Portfolio</span>
          <span className="mt-1 block text-sm font-black uppercase tracking-wide md:text-xl">Arnas Jelizarovas</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <a className="header-social" href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`} aria-label={`Call ${profile.phone}`} title={`Call ${profile.phone}`}><HiOutlinePhone /></a>
          <a className="header-social" href={`sms:${profile.phone.replace(/[^+\d]/g, '')}`} aria-label={`Text ${profile.phone}`} title={`Text ${profile.phone}`}><HiOutlineChatAlt2 /></a>
          <Link className="header-social" to="/contact" aria-label={`Email ${profile.email}`} title={profile.email}><HiMail /></Link>
          <a className="header-social" href={profile.github} target="_blank" rel="noreferrer" aria-label="Arnas Jelizarovas on GitHub" title="GitHub"><GrGithub /></a>
          <a className="header-social" href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="Arnas Jelizarovas on LinkedIn" title="LinkedIn"><GrLinkedin /></a>
        </div>
      </div>
    </header>
    <nav className="hidden border-b border-slate-200 bg-white md:block">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2 text-xs font-bold lg:px-8">
        <Link to="/" className="tracking-tight">JELIZAROVAS.COM</Link>
        <div className="flex gap-5"><Link to="/projects" activeProps={{ className: 'text-violet-700' }}>Projects</Link><Link to="/stories" activeProps={{ className: 'text-violet-700' }}>Stories</Link><Link to="/contact" activeProps={{ className: 'text-violet-700' }}>Contact</Link></div>
      </div>
    </nav>
  </>;
}

function SiteFooter() {
  return <footer className="hidden w-full border-t border-slate-200 md:block"><div className="mx-auto flex max-w-6xl flex-col justify-between gap-1 px-5 py-3 text-xs sm:flex-row lg:px-8"><p>Built by Arnas Jelizarovas in Burien, Washington.</p><Link className="font-bold text-violet-700" to="/contact">Get in touch</Link></div></footer>;
}

function MobileNav() {
  const itemClass = 'mobile-nav-item';
  return <nav className="mobile-nav md:hidden" aria-label="Primary navigation">
    <Link to="/" className={itemClass} activeOptions={{ exact: true }} activeProps={{ className: `${itemClass} is-active` }}><HiOutlineHome /><span>Home</span></Link>
    <Link to="/projects" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><HiOutlineViewGrid /><span>Projects</span></Link>
    <Link to="/stories" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><HiOutlineBookOpen /><span>Stories</span></Link>
    <Link to="/contact" className={itemClass} activeProps={{ className: `${itemClass} is-active` }}><HiOutlineMail /><span>Contact</span></Link>
  </nav>;
}

export function PortfolioLayout() {
  return <div className="site-shell flex h-svh flex-col overflow-hidden bg-white text-slate-950"><div className="site-scroll flex min-h-0 flex-1 flex-col overflow-y-auto"><BrandHeader /><Outlet /><SiteFooter /></div><MobileNav /></div>;
}

const magicDiamonds = [
  { className: 'diamond-one', delay: '0s' },
  { className: 'diamond-two', delay: '0.55s' },
  { className: 'diamond-three', delay: '1.1s' },
  { className: 'diamond-four', delay: '1.65s' }
];

function WWWzard({ compact = false }) {
  return <div className={`wwwzard-stage${compact ? ' wwwzard-stage-compact' : ''}`} role="img" aria-label="Isometric wwwzard typing at a computer while diamond-shaped ideas float and pop">
    <div className="wwwzard-typing-sprite" aria-hidden="true" />
    {magicDiamonds.map(diamond => <span key={diamond.className} className={`magic-diamond ${diamond.className}`} style={{ '--diamond-delay': diamond.delay }} aria-hidden="true" />)}
  </div>;
}

const sectionWWWzardSources = {
  projects: { motion: '/images/wwwzard-projects-action-v7.webp', still: '/images/wwwzard-projects-header-v7.png' },
  stories: { motion: '/images/wwwzard-stories-action-v7.webp', still: '/images/wwwzard-stories-header-v7.png' },
  contact: { motion: '/images/wwwzard-contact-action-v7.webp', still: '/images/wwwzard-contact-header-v7.png' }
};

function SectionWWWzard({ section }) {
  const source = sectionWWWzardSources[section];
  return <div className={`section-wwwzard section-wwwzard-${section}`} role="img" aria-label={`${section} wwwzard illustration`}>
    <img className="section-wwwzard-motion" src={source.motion} alt="" aria-hidden="true" />
    <img className="section-wwwzard-still" src={source.still} alt="" aria-hidden="true" />
  </div>;
}

const projectVisualIcons = {
  audio: HiOutlineMicrophone,
  auto: HiOutlineTruck,
  browser: HiOutlineGlobeAlt,
  career: HiOutlineDocumentText,
  desktop: HiOutlineDesktopComputer,
  mobile: HiOutlineDeviceMobile,
  tooling: HiOutlineCode
};

const projectVisualColors = {
  archive: '#475569', audio: '#db2777', auto: '#2563eb', browser: '#7c3aed', career: '#c026d3',
  desktop: '#0891b2', family: '#ea580c', learning: '#64748b', logistics: '#0f766e', lotpro: '#6d28d9',
  mobile: '#16a34a', moving: '#dc2626', network: '#0284c7', operations: '#4338ca', portfolio: '#9333ea',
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

function ProjectVisual({ project, large = false }) {
  const Icon = projectVisualIcons[project.visualKey] || HiOutlineLightningBolt;
  const coverImage = project.coverImage || projectCoverImages[project.visualKey];
  return <div className={`project-visual${large ? ' project-visual-large' : ''}`} style={{ '--project-color': projectVisualColors[project.visualKey] || '#7c3aed' }} aria-hidden="true">
    {coverImage ? <img src={coverImage} alt="" /> : <><Icon /><span>{project.name.slice(0, 1)}</span></>}
  </div>;
}

function StoryVisual({ story }) {
  return <div className={`story-thumbnail story-category-${story.category}`}>
    {story.coverImage ? <img src={story.coverImage} alt="" aria-hidden="true" /> : <HiOutlineBookOpen aria-hidden="true" />}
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
          <h1>I build the tools I wish existed at work.</h1>
          <p>I got into software because I was tired of watching good people fight bad systems. Most of what I build starts with a job I have done myself.</p>
        </div>
        <div className="mobile-hero-actions"><Link to="/projects">See my projects <HiArrowRight /></Link><Link to="/stories">Read the stories <HiArrowRight /></Link></div>
      </div>
    </section>
    <section className="desktop-home-hero mx-auto hidden w-full max-w-6xl flex-1 items-center gap-12 px-5 md:grid md:grid-cols-[0.9fr_1.1fr] lg:px-8">
      <div className="grid place-items-center">
        <WWWzard />
      </div>
      <div>
        <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-tight lg:text-6xl">I build the tools I wish existed at work.</h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-700">I got into software because I was tired of watching good people fight bad systems. Most of what I build starts with a job I have done myself.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/projects" className="inline-flex h-12 items-center gap-2 bg-slate-950 px-5 text-sm font-black text-white hover:bg-violet-700">See my projects <HiArrowRight /></Link><Link to="/stories" className="inline-flex h-12 items-center gap-2 border border-slate-300 px-5 text-sm font-black hover:border-violet-500 hover:text-violet-700">Read the stories <HiArrowRight /></Link></div>
      </div>
    </section>
  </main>;
}

export function ProjectsPage() {
  return <main className="compact-page mx-auto w-full max-w-6xl flex-1">
    <PageIntro section="projects" title="Projects"><p>Products, client work, experiments, and useful little tools.</p></PageIntro>
    <div className="project-count-bar"><strong>{portfolio.projects.length}</strong><span>repositories reviewed</span></div>
    <div className="compact-content compact-project-grid">{portfolio.projects.map(project => <Link key={project.id} to="/projects/$projectSlug" params={{ projectSlug: project.slug }} className="compact-project-card">
      <ProjectVisual project={project} />
      <div className="min-w-0"><span>{project.status}</span><h2>{project.name}</h2><p className="compact-project-summary">{project.shortDescription}</p></div><HiArrowRight aria-hidden="true" />
    </Link>)}</div>
  </main>;
}

export function ProjectCaseStudyPage({ project }) {
  const currentIndex = portfolio.projects.findIndex(candidate => candidate.id === project.id);
  const nextProject = portfolio.projects[(currentIndex + 1) % portfolio.projects.length];
  const caseStudy = project.caseStudy || {};
  return <main className="case-study-page mx-auto w-full max-w-6xl flex-1">
    <div className="case-back-row"><Link to="/projects"><HiArrowLeft />All projects</Link></div>
    <section className="case-hero">
      <ProjectVisual project={project} large />
      <div><span>{project.status}</span><h1>{project.name}</h1><p>{project.shortDescription}</p><div className="case-links">{project.url && <a href={project.url} target="_blank" rel="noreferrer"><HiOutlineExternalLink />Open project</a>}{project.repo && <a href={project.repo} target="_blank" rel="noreferrer"><GrGithub />Source</a>}</div></div>
    </section>
    <article className="case-study-content">
      <section><h2>The problem</h2><p>{caseStudy.problem || caseStudy.summary}</p></section>
      <section><h2>What I built</h2><p>{caseStudy.solution || caseStudy.summary}</p></section>
      {caseStudy.highlights?.length > 0 && <section className="case-wide"><h2>What it handles</h2><ul>{caseStudy.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul></section>}
      {project.proof && <section className="case-result case-wide"><h2>Result</h2><strong>{project.proof.metric.value}</strong><p>{project.proof.description}</p></section>}
      <section className="case-facts case-wide"><h2>Project details</h2><dl><div><dt>Role</dt><dd>{project.role}</dd></div><div><dt>Access</dt><dd>{project.visibility === 'private' ? 'Private source' : 'Public source'}</dd></div><div><dt>Built with</dt><dd>{project.techStack?.join(', ') || project.language || 'Web'}</dd></div>{project.updatedAt && <div><dt>Last reviewed work</dt><dd>{new Date(`${project.updatedAt}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</dd></div>}</dl></section>
    </article>
    <Link to="/projects/$projectSlug" params={{ projectSlug: nextProject.slug }} className="next-case"><span>Next case study</span><strong>{nextProject.name}</strong><HiArrowRight /></Link>
  </main>;
}

function ResumeRequestForm() {
  const [form, setForm] = useState(emptyRequest);
  const [state, setState] = useState({ saving: false, error: '', requestId: '' });
  const submit = async event => {
    event.preventDefault(); setState({ saving: true, error: '', requestId: '' });
    try {
      const [{ httpsCallable }, { getFirebaseServices }] = await Promise.all([import('firebase/functions'), import('../../../core/firebase/client')]);
      const { functions } = getFirebaseServices({ useEmulators: import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true' });
      const result = await httpsCallable(functions, 'requestResumeAccess')(form);
      setState({ saving: false, error: '', requestId: result.data.requestId }); setForm(emptyRequest);
    } catch (error) { setState({ saving: false, error: error.message || 'Your request could not be submitted.', requestId: '' }); }
  };
  const field = (key, label, props = {}) => <label><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">{label}</span><input {...props} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} className="h-11 w-full border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500" /></label>;
  return <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
    {field('name', 'Your name', { required: true, autoComplete: 'name' })}{field('email', 'Work email', { required: true, type: 'email', autoComplete: 'email' })}{field('company', 'Company', { required: true, autoComplete: 'organization' })}
    <label><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">Role or opening</span><input required value={form.role} onChange={event => setForm({ ...form, role: event.target.value })} className="h-11 w-full border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500" placeholder="Job title or posting link" /><span className="mt-1.5 block text-xs leading-5 text-slate-500">I tailor the résumé to the role, so a title or job link helps me send the right version.</span></label>
    <label className="md:col-span-2"><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">Any note you want to leave me?</span><textarea maxLength="1200" value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} className="min-h-28 w-full border border-slate-300 bg-white p-3 text-sm leading-6 outline-none focus:border-violet-500" placeholder="Optional" /></label>
    <input aria-hidden="true" tabIndex="-1" autoComplete="off" value={form.website} onChange={event => setForm({ ...form, website: event.target.value })} className="hidden" />
    {state.error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800 md:col-span-2">{state.error}</p>}{state.requestId && <p className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 md:col-span-2">Request received. I will review it and send a private link with a separate reference number.</p>}
    <button disabled={state.saving} className="h-12 bg-slate-950 px-5 text-sm font-black uppercase tracking-wide text-white hover:bg-violet-700 disabled:opacity-60 md:col-span-2">{state.saving ? 'Sending request…' : 'Request résumé'}</button>
  </form>;
}

export function ResumeRequestPage() {
  return <main className="border-b border-slate-200 bg-slate-50"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-20"><div><HiOutlineDocumentText className="h-10 w-10 text-violet-600" /><p className="mt-6 text-[11px] font-black uppercase tracking-[0.18em] text-violet-700">Résumé requests</p><h1 className="mt-2 text-4xl font-black tracking-tight">Need a copy?</h1><p className="mt-5 max-w-md leading-7 text-slate-600">I keep my résumé off the public web. Send me the role and I will share a private link with the version that fits it best.</p><Link to="/projects" className="mt-7 inline-flex items-center gap-2 text-sm font-black text-violet-700">See my project work <HiArrowRight /></Link></div><ResumeRequestForm /></div></main>;
}

function formatStoryDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function StoryFilters({ search, onChange, resultCount }) {
  const recentMenu = useRef(null);
  const categoryLabel = STORY_CATEGORIES.find(item => item.id === search.category)?.label || 'All stories';
  const rangeLabel = STORY_DATE_RANGES.find(item => item.id === search.range)?.label || 'Any time';
  const recentLabel = search.range !== 'all' ? rangeLabel : search.sort === 'oldest' ? 'Oldest' : 'Recent';
  const choose = (patch) => {
    onChange(patch);
    if (recentMenu.current) recentMenu.current.open = false;
  };

  return <div className="story-filter-shell" aria-label="Story filters">
    <label className="story-select-control"><HiOutlineTag aria-hidden="true" /><span>{categoryLabel}</span><select aria-label="Filter stories by category" value={search.category} onChange={event => onChange({ category: event.target.value })}>
      <option value="all">All stories</option>{STORY_CATEGORIES.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}
    </select><HiChevronDown aria-hidden="true" /></label>
    <details className="story-recent-menu" ref={recentMenu}>
      <summary><HiOutlineClock aria-hidden="true" /><span>{recentLabel}</span><HiChevronDown aria-hidden="true" /></summary>
      <div className="story-recent-panel">
        <fieldset><legend>Order</legend>{STORY_SORTS.map(sort => <button type="button" key={sort.id} className={search.sort === sort.id ? 'is-selected' : ''} onClick={() => choose({ sort: sort.id })}>{sort.label}</button>)}</fieldset>
        <fieldset><legend>Date range</legend>{STORY_DATE_RANGES.map(range => <button type="button" key={range.id} className={search.range === range.id ? 'is-selected' : ''} onClick={() => choose({ range: range.id })}>{range.label}</button>)}</fieldset>
      </div>
    </details>
    <span className="story-result-count">{resultCount} {resultCount === 1 ? 'story' : 'stories'}</span>
  </div>;
}

export function StoriesPage({ search: incomingSearch, onSearchChange }) {
  const search = normalizeStorySearch(incomingSearch);
  const [page, setPage] = useState(1);
  const sentinel = useRef(null);
  const filteredStories = useMemo(() => filterAndSortStories(portfolio.stories, search), [search.category, search.range, search.sort]);
  const visibleStories = visibleStoryPage(filteredStories, page, 6);
  const hasMore = visibleStories.length < filteredStories.length;

  useEffect(() => setPage(1), [search.category, search.range, search.sort]);
  useEffect(() => {
    if (!hasMore || !sentinel.current || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setPage(current => current + 1);
    }, { rootMargin: '240px 0px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, filteredStories.length]);

  const updateSearch = patch => onSearchChange({ ...search, ...patch });

  return <main className="compact-page stories-page mx-auto w-full max-w-6xl flex-1">
    <PageIntro section="stories" title="Stories"><p>The decisions, repairs, and odd problems behind the work.</p></PageIntro>
    <StoryFilters search={search} onChange={updateSearch} resultCount={filteredStories.length} />
    <div className="compact-content compact-story-grid">{visibleStories.map(story => <Link key={story.id} to="/stories/$storySlug" params={{ storySlug: story.slug }} className="compact-story-card">
      <StoryVisual story={story} />
      <div className="compact-story-copy"><div className="story-card-meta"><span>{STORY_CATEGORIES.find(category => category.id === story.category)?.label || story.category}</span><time dateTime={story.publishedAt}>{formatStoryDate(story.publishedAt)}</time></div><h2>{story.title}</h2><p>{story.summary}</p></div><HiArrowRight aria-hidden="true" />
    </Link>)}</div>
    {filteredStories.length === 0 && <div className="story-empty"><HiOutlineSearch /><h2>No stories match those filters.</h2><button type="button" onClick={() => onSearchChange({ category: 'all', range: 'all', sort: 'newest' })}>Show every story</button></div>}
    <div ref={sentinel} className="story-sentinel" aria-hidden="true" />
    {hasMore && <button type="button" className="story-load-more" onClick={() => setPage(current => current + 1)}>Load more stories</button>}
  </main>;
}

export function StoryPage({ story }) {
  const category = STORY_CATEGORIES.find(item => item.id === story.category);
  return <main className="story-page mx-auto w-full max-w-6xl flex-1">
    <section className="story-hero">
      <StoryVisual story={story} />
      <div><Link to="/stories" className="story-back"><HiArrowLeft />All stories</Link><p className="story-kicker">{category?.label || story.category}</p><h1>{story.title}</h1><div className="story-byline"><time dateTime={story.publishedAt}>{formatStoryDate(story.publishedAt)}</time><span>{story.readingMinutes || 4} min read</span></div></div>
    </section>
    <article className="story-article">
      <p className="story-deck">{story.summary}</p>
      <div className="story-content-html" dangerouslySetInnerHTML={{ __html: story.contentHtml }} />
      {story.sourceLinks?.length > 0 && <footer className="story-sources"><strong>Source</strong>{story.sourceLinks.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><GrGithub />{source.label}<HiOutlineExternalLink /></a>)}</footer>}
      <Link to="/stories" className="story-end-link"><HiArrowLeft />Back to all stories</Link>
    </article>
  </main>;
}

function ContactForm() {
  const [form, setForm] = useState(emptyContact);
  const [state, setState] = useState({ saving: false, error: '', sent: false });
  const update = key => event => setForm({ ...form, [key]: event.target.value });
  const submit = async event => {
    event.preventDefault(); setState({ saving: true, error: '', sent: false });
    try {
      const [{ httpsCallable }, { getFirebaseServices }] = await Promise.all([import('firebase/functions'), import('../../../core/firebase/client')]);
      const { functions } = getFirebaseServices({ useEmulators: import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true' });
      await httpsCallable(functions, 'submitPortfolioContact')(form);
      setForm(emptyContact); setState({ saving: false, error: '', sent: true });
    } catch (error) { setState({ saving: false, error: error.message || 'Your message could not be sent.', sent: false }); }
  };
  const inputClass = 'contact-field w-full bg-transparent pr-3 text-sm outline-none';
  return <form onSubmit={submit} className="contact-form">
    <label><span className="form-label">Your name</span><span className="contact-control"><HiOutlineUser aria-hidden="true" /><input required autoComplete="name" value={form.name} onChange={update('name')} className={inputClass} placeholder="Your name" /></span></label>
    <label><span className="form-label">Contact info</span><span className="contact-control"><HiOutlineAtSymbol aria-hidden="true" /><input required autoComplete="email" value={form.contactInfo} onChange={update('contactInfo')} className={inputClass} placeholder="Email or phone" /></span></label>
    <label><span className="form-label">Company</span><span className="contact-control"><HiOutlineOfficeBuilding aria-hidden="true" /><input autoComplete="organization" value={form.company} onChange={update('company')} className={inputClass} placeholder="Company name" /></span></label>
    <label><span className="form-label">What is this about?</span><span className="contact-control"><HiOutlineQuestionMarkCircle aria-hidden="true" /><input required value={form.subject} onChange={update('subject')} className={inputClass} placeholder="A role, a project, or a quick hello" /></span></label>
    <label className="contact-message-wrap"><span className="form-label">Message</span><span className="contact-control contact-control-message"><HiOutlinePencilAlt aria-hidden="true" /><textarea required maxLength="3000" value={form.message} onChange={update('message')} className="contact-message w-full bg-transparent pr-3 pt-2 text-sm leading-5 outline-none" placeholder="Write your message" /></span></label>
    <input aria-hidden="true" tabIndex="-1" autoComplete="off" value={form.website} onChange={update('website')} className="hidden" />
    {state.error && <p role="alert" className="border border-red-200 bg-red-50 p-2 text-xs text-red-800">{state.error}</p>}
    {state.sent && <p role="status" className="border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-900">Message sent. I will get back to you using the contact info above.</p>}
    <button disabled={state.saving} className="contact-submit h-10 px-5 text-sm font-black text-white disabled:opacity-60">{state.saving ? 'Sending…' : <><span>Send message</span><HiOutlinePaperAirplane aria-hidden="true" /></>}</button>
  </form>;
}

export function ContactPage() {
  return <main className="compact-page contact-page mx-auto w-full max-w-6xl flex-1">
    <PageIntro section="contact" title="Contact"><p>Send me a note.</p></PageIntro>
    <ContactForm />
  </main>;
}

export function NotFoundPage() {
  return <main className="mx-auto max-w-6xl px-5 py-24 text-center lg:px-8"><p className="text-[11px] font-black uppercase tracking-[0.18em] text-violet-700">404</p><h1 className="mt-3 text-4xl font-black">I do not have a page here.</h1><Link to="/" className="mt-7 inline-flex items-center gap-2 font-black text-violet-700"><HiArrowLeft />Return home</Link></main>;
}
