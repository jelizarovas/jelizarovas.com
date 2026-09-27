// Portfolio intent, not Posecraft API names. Keep this adapter independent of the lab.
export const characterUsage = Object.freeze({
  projects: { activity: 'build', motion: '/images/wwwzard-projects-action-v7.webp', still: '/images/wwwzard-projects-header-v7.png' },
  stories: { activity: 'read', motion: '/images/wwwzard-stories-action-v7.webp', still: '/images/wwwzard-stories-header-v7.png' },
  contact: { activity: 'ready', motion: '/images/wwwzard-contact-action-v7.webp', still: '/images/wwwzard-contact-header-v7.png' }
});

export function contactActivity(submission, typing, completedFields = 0) {
  if (submission === 'sending') return 'sending';
  if (submission === 'sent') return 'sent';
  if (submission === 'error') return 'error';
  return typing ? 'typing' : completedFields >= 3 ? 'almost-done' : 'ready';
}

export const contactCompletion = form => ['name', 'contactInfo', 'subject', 'message'].filter(key => String(form[key] || '').trim().length > 0).length;
