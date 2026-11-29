import snapshot from './portfolio.json';

// The tracked snapshot omits the phone number (public repo). `npm run sync:portfolio`
// writes it to the gitignored contact.local.json, which is bundled when present.
const [contact = {}] = Object.values(import.meta.glob('./contact.local.json', { eager: true, import: 'default' }));

export default { ...snapshot, profile: { ...snapshot.profile, ...contact } };
