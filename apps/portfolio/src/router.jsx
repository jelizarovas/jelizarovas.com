import React, { Suspense } from 'react';
import { createRootRoute, createRoute, createRouter, notFound, redirect, useNavigate } from '@tanstack/react-router';
import portfolio from './api/portfolio.json';
import { ContactPage, HomePage, NotFoundPage, PortfolioLayout, ProjectCaseStudyPage, ProjectsPage, ResumeRequestPage, StoriesPage, StoryPage } from './App';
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
  component: HomePage
});

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects',
  component: ProjectsPage
});

const storiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stories',
  validateSearch: search => normalizeStorySearch(search, portfolio.storyCategories),
  component: StoriesRoute
});

function StoriesRoute() {
  const search = storiesRoute.useSearch();
  const navigate = useNavigate({ from: '/stories' });
  return <StoriesPage search={search} onSearchChange={nextSearch => navigate({ search: nextSearch, replace: true })} />;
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
  scrollRestoration: true
});
