import { expect, test } from '@playwright/test';

test('frog and observation card repeat across video loops', async ({ page }) => {
  await page.addInitScript(() => {
    // Some players can stop presenting frame callbacks at a native loop boundary.
    // The overlay should still update when the video clock continues advancing.
    HTMLVideoElement.prototype.requestVideoFrameCallback = () => 1;
  });
  await page.goto('/en/');
  const states = await page.locator('#hero-frog-video').evaluate(async video => {
    const card = document.querySelector('.frog-record');
    const title = card.querySelector('strong');
    const dot = card.querySelector('.frog-record-dot');
    video.currentTime = 0;
    video.playbackRate = 2;
    await video.play();

    return new Promise((resolve, reject) => {
      const loops = [];
      let previousTime = 0;
      let seen = {};
      let visibilityChanges = 0;
      const observer = new MutationObserver(records => {
        for (const [index, record] of records.entries()) {
          const before = (record.oldValue || '').split(/\s+/).includes('is-visible');
          const next = records[index + 1];
          const after = next ? (next.oldValue || '').split(/\s+/).includes('is-visible')
            : card.classList.contains('is-visible');
          if (before !== after) visibilityChanges++;
        }
      });
      observer.observe(card, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
      const timeout = setTimeout(() => {
        observer.disconnect();
        reject(new Error('Three video loops did not complete'));
      }, 25000);
      function sample() {
        const time = video.currentTime;
        if (time < previousTime - 1) {
          loops.push({ ...seen, visibilityChanges });
          seen = {};
          visibilityChanges = 0;
        }
        previousTime = time;
        if (loops.length === 3) {
          clearTimeout(timeout);
          observer.disconnect();
          resolve(loops);
          return;
        }
        const opacity = Number(getComputedStyle(card).opacity);
        const filter = getComputedStyle(video).filter;
        if (time > .16 && time < .4) seen.reset = opacity === 0 && filter === 'grayscale(0)';
        if (time > 1.2 && time < 1.7) seen.appeared = opacity === 1 && filter === 'grayscale(0)';
        if (time > 2.6 && time < 4.8) {
          const bounds = title.getBoundingClientRect();
          const dotBounds = dot.getBoundingClientRect();
          seen.frozen = filter === 'grayscale(1)' && card.classList.contains('is-expanded')
            && opacity === 1 && Math.abs(bounds.top + bounds.height / 2 - dotBounds.top - dotBounds.height / 2) < 1;
        }
        if (time > 7.3 && time < 8.2) seen.resumed = opacity === 0 && filter === 'grayscale(0)';
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
  });
  expect(states).toEqual(Array.from({ length: 3 }, () => ({
    reset: true,
    appeared: true,
    frozen: true,
    resumed: true,
    visibilityChanges: 2,
  })));
});

test('a stale timeupdate cannot hide a card shown by the playback clock', async ({ page }) => {
  await page.goto('/en/');
  const video = page.locator('#hero-frog-video');
  const card = page.locator('.frog-record');
  await expect(card).toHaveClass(/is-visible/);
  const stayedVisible = await video.evaluate(element => {
    const observation = document.querySelector('.frog-record');
    if (!observation.classList.contains('is-visible')) return false;
    Object.defineProperty(element, 'currentTime', { configurable: true, value: 0 });
    try {
      element.dispatchEvent(new Event('timeupdate'));
      return observation.classList.contains('is-visible');
    } finally {
      delete element.currentTime;
    }
  });
  expect(stayedVisible).toBe(true);
});

test('the first reveal fades in at the center of the video', async ({ page }) => {
  await page.goto('/en/', { waitUntil: 'domcontentloaded' });
  const firstReveal = await page.locator('#hero-frog-video').evaluate(video => {
    const card = document.querySelector('.frog-record');
    const hero = video.closest('.hero-frog');
    return new Promise((resolve, reject) => {
      let lastOpacity = 0;
      let fadedIn = false;
      let centered = true;
      let steady = true;
      const timeout = setTimeout(() => reject(new Error('First reveal did not complete')), 8000);
      function sample() {
        const opacity = Number(getComputedStyle(card).opacity);
        if (opacity > 0) {
          const bounds = card.getBoundingClientRect();
          const videoBounds = hero.getBoundingClientRect();
          centered &&= Math.abs(bounds.x + bounds.width / 2 - videoBounds.x - videoBounds.width / 2) < 1;
          steady &&= opacity + .01 >= lastOpacity && getComputedStyle(card).transform === 'none';
          fadedIn ||= opacity < .99;
        }
        lastOpacity = opacity;
        if (video.currentTime >= 1.05) {
          clearTimeout(timeout);
          resolve({ centered, steady, fadedIn, visible: opacity === 1 });
        } else {
          requestAnimationFrame(sample);
        }
      }
      requestAnimationFrame(sample);
    });
  });
  expect(firstReveal).toEqual({ centered: true, steady: true, fadedIn: true, visible: true });
});
