import React, { Suspense } from 'react';
import { createRootRoute, createRoute, createRouter, notFound, redirect, useNavigate } from '@tanstack/react-router';
import portfolio from './api/site';
import { ContactPage, HomePage, NotFoundPage, PortfolioLayout, ProjectCaseStudyPage, ProjectsPage, ResumeRequestPage, StoriesPage, StoryPage } from './App';
import { prewarmCharacter } from './characters/PortfolioCharacter';
import { prewarmHome } from './characters/WwwzardIllustration';
import { loadPoster } from './characters/posters';
import { normalizeStorySearch } from '../../../core/domain/story-catalog';
const AnimationLab = React.lazy(() => import('./wwwzard/AnimationLab'));

const projectBySlug = new Map(portfolio.projects.map(project => [project.slug, project]));
const storyBySlug = new Map(portfolio.stories.map(story => [story.slug, story]));

const rootRoute = createRootRoute({
  component: PortfolioLayout,
  notFoundComponent: NotFoundPage
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  loader: () => { void prewarmHome().catch(() => {}); return null; },
  component: HomePage
});

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects',
  // Wait only for the small poster so the character box is never empty; the rig follows.
  loader: () => { void prewarmCharacter('projects'); return loadPoster('projects'); },
  component: ProjectsPage
});

const storiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stories',
  validateSearch: search => normalizeStorySearch(search, portfolio.storyCategories),
  // Wait only for the small poster so the character box is never empty; the rig follows.
  loader: () => { void prewarmCharacter('stories'); return loadPoster('stories'); },
  component: StoriesRoute
});

function StoriesRoute() {
  const search = storiesRoute.useSearch();
  const navigate = useNavigate({ from: '/stories' });
  return <StoriesPage search={search} onSearchChange={nextSearch => navigate({ search: nextSearch, replace: true, resetScroll: false })} />;
}

const formerBlogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/blog',
  beforeLoad: () => { throw redirect({ to: '/stories', replace: true }); }
});

const storyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stories/$storySlug',
  loader: ({ params }) => {
    const story = storyBySlug.get(params.storySlug);
    if (!story) throw notFound();
    return story;
  },
  component: () => <StoryPage story={storyRoute.useLoaderData()} />
});

const contactRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contact',
  // Wait only for the small poster so the character box is never empty; the rig follows.
  loader: () => { void prewarmCharacter('contact'); return loadPoster('contact'); },
  component: ContactPage
});

const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects/$projectSlug',
  loader: ({ params }) => {
    const project = projectBySlug.get(params.projectSlug);
    if (!project) throw notFound();
    return project;
  },
  component: () => <ProjectCaseStudyPage project={projectRoute.useLoaderData()} />
});

const resumeRequestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/request-resume',
  component: ResumeRequestPage
});

const animationLabRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/lab/wwwzard',
  component: () => <Suspense fallback={<p className="p-6">Loading motion lab...</p>}><AnimationLab /></Suspense>
});

const routeTree = rootRoute.addChildren([homeRoute, projectsRoute, projectRoute, storiesRoute, storyRoute, formerBlogRoute, contactRoute, resumeRequestRoute, animationLabRoute]);

export const portfolioRouter = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  scrollRestorationBehavior: 'instant',
  scrollToTopSelectors: ['.site-scroll']
});

if (typeof window !== 'undefined' && !navigator.connection?.saveData) {
  const schedule = window.requestIdleCallback || (fn => setTimeout(fn, 1200));
  schedule(() => {
    void prewarmHome().catch(() => {});
    void prewarmCharacter('projects');
    void prewarmCharacter('stories');
    void prewarmCharacter('contact');
  });
}
