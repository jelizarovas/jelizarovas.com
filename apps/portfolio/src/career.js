import portfolio from './api/portfolio.json';
import { callCareer } from '../../../core/ukis/call.js';

export async function submitCareerRequest(kind, fields) {
  const delivery = portfolio.delivery;
  if (!delivery?.handle || !delivery?.functionsBase) {
    throw new Error('The contact service is being connected. Please use the contact buttons above.');
  }
  const name = kind === 'resume' ? 'careerRequestResume' : 'careerSubmitContact';
  const result = await callCareer(delivery.functionsBase, name, { ...fields, handle: delivery.handle });
  if (!result.requestId) throw new Error('Career did not confirm receipt. Please try again later.');
  return result;
}
