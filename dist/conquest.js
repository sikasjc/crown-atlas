import { occupationClaim } from './diplomacy.js';
import { justCause } from './titles.js';
import { occupationImpact } from './settlement-economy.js';

// A treaty passes the same banner and garrison to its new lord without displacing civilians.
export function transferSettlement(state, site, owner, garrison, violent = true, playerAttack = false) {
  const market = state.sites[site.id];
  market.garrison = Math.max(0, Math.floor(garrison));
  delete market.guardRoster;
  if (market.faction === owner) return '';
  const previous = market.faction;
  delete market.counterclaim;
  market.faction = owner;
  market.lastOccupiedDay = state.day;
  const displaced = violent ? occupationImpact(state,site) : 0;
  return site.name + '由' + previous + '转归' + owner + '。' +
    (displaced ? '战乱使 ' + displaced + ' 名居民离开当地。' : '')+
    (violent&&playerAttack?occupationClaim(state,site,previous,owner)+justCause(state,site.id,previous):'');
}
