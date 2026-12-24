import { councilPath, councils } from '../../lib/data';
import { GUIDES } from '../../lib/guides';
import { money } from '../../lib/format';
import { SITE_URL } from '../../lib/site';
export const dynamic = 'force-static';
export function GET() {
  const cs = councils();
  const lines = ['# RubbishTips', '', '> Australian tips and transfer stations: gate prices, opening hours, public holidays and free vouchers, each read on a council or operator page on the date shown.', '', '## Guides', '', ...GUIDES.map(g => `- [${g.title}](${SITE_URL}/guides/${g.slug}/): ${g.description}`)];
  for (const c of cs) {
    const pick = (...k: string[]) => c.facts.filter(f => k.includes(f.kind));
    lines.push('', `## ${c.name}, ${c.state.toUpperCase()}`, '', `Page: ${SITE_URL}${councilPath(c)} (checked ${c.checked})`, '', ...pick('voucher', 'hours', 'holiday-hours').map(f => `- ${f.text}`), ...pick('price').filter(f => f.amount !== null).map(f => `- ${f.text} [${money(f.amount!)}${f.amount ? ' ' + f.unit : ''}${/^20/.test(f.feeYear) ? `, ${f.feeYear}` : ''}, checked ${f.checked}]`));
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
