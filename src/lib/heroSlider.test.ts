import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSlideState, formatSlideCounter, getOrbitAngleDegrees } from './heroSlider';

test('forward autoplay moves right-to-left and wraps smoothly clockwise across last-to-first boundary', () => {
  let state = { activeIndex: 0, orbitStep: 0, direction: 1 as 1 | -1 };
  for (let i = 1; i <= 4; i++) {
    state = advanceSlideState(state, i, 5, 1);
    assert.equal(state.activeIndex, i);
    assert.equal(state.orbitStep, i);
    assert.equal(state.direction, 1);
  }
  const wrapped = advanceSlideState(state, 0, 5, 1);
  assert.equal(wrapped.activeIndex, 0);
  assert.equal(wrapped.orbitStep, 5);
  assert.equal(wrapped.direction, 1);
  assert.equal(getOrbitAngleDegrees(wrapped.orbitStep, 5, -38), 322);
});

test('previous navigation reverses direction cleanly and steps orbit counter-clockwise', () => {
  const state = { activeIndex: 0, orbitStep: 0, direction: 1 as 1 | -1 };
  const prev = advanceSlideState(state, -1, 5, -1);
  assert.equal(prev.activeIndex, 4);
  assert.equal(prev.orbitStep, -1);
  assert.equal(prev.direction, -1);
});

test('direct tab click selects shortest arc direction', () => {
  const state = { activeIndex: 1, orbitStep: 1, direction: 1 as 1 | -1 };
  const fwd = advanceSlideState(state, 3, 5);
  assert.equal(fwd.activeIndex, 3);
  assert.equal(fwd.direction, 1);
  assert.equal(fwd.orbitStep, 3);

  const bwd = advanceSlideState(fwd, 2, 5);
  assert.equal(bwd.activeIndex, 2);
  assert.equal(bwd.direction, -1);
  assert.equal(bwd.orbitStep, 2);
});

test('formats bilingual counters cleanly', () => {
  assert.equal(formatSlideCounter(0, 'en'), '01');
  assert.equal(formatSlideCounter(4, 'en'), '05');
  assert.equal(formatSlideCounter(0, 'bn'), '০১');
  assert.equal(formatSlideCounter(4, 'bn'), '০৫');
});
