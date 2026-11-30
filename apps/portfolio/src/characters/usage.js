// Portfolio intent, not Posecraft API names. Keep this adapter independent of the lab.
export const characterUsage = Object.freeze({
  projects: { activity: 'build', motion: '/images/wwwzard-projects-action-v7.webp', still: '/images/wwwzard-projects-still-v7.webp' },
  stories: { activity: 'read', motion: '/images/wwwzard-stories-action-v7.webp', still: '/images/wwwzard-stories-still-v7.webp' },
  contact: { activity: 'ready', motion: '/images/wwwzard-contact-action-v7.webp', still: '/images/wwwzard-contact-still-v7.webp' }
});

export function contactActivity(submission, typing, completedFields = 0) {
  if (submission === 'sending') return 'sending';
  if (submission === 'sent') return 'sent';
  if (submission === 'error') return 'error';
  return typing ? 'typing' : completedFields >= 3 ? 'almost-done' : 'ready';
}

export const contactCompletion = form => ['name', 'contactInfo', 'subject', 'message'].filter(key => String(form[key] || '').trim().length > 0).length;
