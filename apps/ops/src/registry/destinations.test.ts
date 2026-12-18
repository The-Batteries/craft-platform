import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AddonNavItem } from '@craft/contract';
import { buildDestinations, findDestination, surfaceForNav } from './destinations';

const navigation: AddonNavItem[] = [
  { id: 'command-center', label: 'Command Center', icon: 'home', order: 0, addonName: 'core' },
  { id: 'organization', label: 'Organization', icon: 'users', order: 10, addonName: 'core' },
  { id: 'finance', label: 'Finance', icon: 'landmark', order: 20, addonName: 'addon-finance' },
  { id: 'finance', label: 'Finance (duplicate)', icon: 'landmark', order: 21, addonName: 'addon-finance' },
];

test('every module appears exactly once even with duplicate navigation input', () => {
  const destinations = buildDestinations(navigation);
  const ids = destinations.map((destination) => destination.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.filter((id) => id === 'finance').length, 1);
  assert.equal(findDestination(destinations, 'finance')?.label, 'Finance');
});

test('governance destinations exist once and admin only for administrators', () => {
  const standard = buildDestinations(navigation);
  assert.ok(findDestination(standard, 'governance'));
  assert.equal(findDestination(standard, 'admin'), null);

  const admin = buildDestinations(navigation, { isAdmin: true });
  assert.equal(admin.filter((d) => d.id === 'admin').length, 1);
});

test('every destination maps to exactly one surface', () => {
  const destinations = buildDestinations(navigation, { isAdmin: true });
  assert.equal(surfaceForNav('command-center'), 'deck');
  assert.equal(surfaceForNav('finance'), 'workbench');
  assert.equal(surfaceForNav('observability'), 'observatory');
  assert.equal(surfaceForNav('admin'), 'studio');
  assert.ok(destinations.every((d) => typeof d.surface === 'string' && d.surface.length > 0));
});

