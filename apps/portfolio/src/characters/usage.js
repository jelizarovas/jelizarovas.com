// Portfolio intent, not Posecraft API names. Keep this adapter independent of the lab.
export const characterUsage = Object.freeze({
  projects: { activity: 'build' },
  stories: { activity: 'read' },
  contact: { activity: 'ready' }
});

export function contactActivity(submission, typing, completedFields = 0) {
  if (submission === 'sending') return 'sending';
  if (submission === 'sent') return 'sent';
  if (submission === 'error') return 'error';
  return typing ? 'typing' : completedFields >= 3 ? 'almost-done' : 'ready';
}

export const contactCompletion = form => ['name', 'contactInfo', 'subject', 'message'].filter(key => String(form[key] || '').trim().length > 0).length;
