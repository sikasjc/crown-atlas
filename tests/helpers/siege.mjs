import assert from 'node:assert/strict';
import {createSiege} from '../../dist/siege-rules.js';

export function assault(battle,route='ram'){
  const fight=createSiege(battle);
  assert.ok(fight.start());
  if(route)assert.ok(fight.command(route));
  for(let i=0;i<3200&&!fight.outcome;i++){
    if((fight.state.gateBroken||fight.state.wallTaken)&&fight.state.attackOrder!=='storm')fight.command('storm');
    if(!fight.state.volleyWait)fight.command('volley');
    fight.update(.08);
  }
  assert.ok(fight.outcome);
  return {token:battle.token,outcome:fight.outcome,report:fight.report()};
}
