import assert from 'node:assert/strict';
import test from 'node:test';
import { cableBetween, heightAt, planBridge } from '../src/features/bay-scene/bridge.ts';
import { isSmall, LANDING, shiftFor } from '../src/features/bay-scene/city.ts';

for (const [name, width, height, nearTower] of [['desktop', 480, 300, 102], ['phone', 195, 422, 22], ['window', 420, 260, 90], ['ultrawide', 860, 288, 99]] as const) {
  test(`the bridge holds together on a ${name}`, () => {
    const landing = LANDING + shiftFor(width);
    const bridge = planBridge({ waterline: Math.round(height * 0.72), nearTower, landing, small: isSmall(width) });
    const { towers, road, suspenders } = bridge;
    towers.slice(1).forEach((tower, i) => {
      assert.ok(tower.x > towers[i].x, 'towers go left to right');
      assert.ok(tower.deck - tower.top < towers[i].deck - towers[i].top, 'far towers are shorter');
    });
    assert.ok(towers.every((tower) => tower.x < landing), 'every tower stands in the water, not in the city');
    road.slice(1).forEach((spot, i) => assert.ok(spot.x > road[i].x, 'the road never turns back'));
    for (const tower of towers) assert.equal(Math.round(heightAt(road, tower.x)), tower.deck);
    assert.equal(cableBetween(towers[0], towers[1])[0].y, towers[0].top);
    assert.ok(suspenders.length >= 8);
    for (const { top, bottom } of suspenders) assert.ok(top < bottom, 'cables hang above the road');
  });
}
