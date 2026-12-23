import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  cardinalDirectionArabic,
  formatDistanceKm,
  KAABA_LATITUDE,
  KAABA_LONGITUDE,
} from './qibla';

test('Qibla bearings match known reference cities', () => {
  assert.ok(Math.abs(calculateQiblaBearing(30.0444, 31.2357) - 136.1) < 1.5);
  assert.ok(Math.abs(calculateQiblaBearing(51.5074, -0.1278) - 119.0) < 1.5);
  assert.ok(Math.abs(calculateQiblaBearing(24.7136, 46.6753) - 244.0) < 1.5);
  assert.ok(Math.abs(calculateQiblaBearing(-6.2088, 106.8456) - 295.2) < 1.5);
});

test('Distance to Kaaba is zero at exact coordinates', () => {
  assert.ok(calculateDistanceToKaabaKm(KAABA_LATITUDE, KAABA_LONGITUDE) < 0.05);
  assert.equal(formatDistanceKm(0.45), '450 م');
  assert.equal(formatDistanceKm(12.34), '12.3 كم');
  assert.equal(formatDistanceKm(1285.2), '1285 كم');
});

test('Arabic cardinal directions resolve cleanly', () => {
  assert.equal(cardinalDirectionArabic(0), 'شمال');
  assert.equal(cardinalDirectionArabic(136), 'جنوب شرق');
  assert.equal(cardinalDirectionArabic(270), 'غرب');
});
