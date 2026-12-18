// Records a scripted walkthrough of a local HTML prototype as a crisp 2x phone video.
// Usage: node record.js   (see README.md for setup and the ffmpeg encode step)
const { chromium } = require('playwright-core');
const fs = require('fs');

// ---- CONFIG ---------------------------------------------------------------
const URL = 'http://localhost:8777/index.html'; // serve the project folder first
const W = 375, H = 812, SCALE = 2;              // design size and output scale
// ---------------------------------------------------------------------------

(async () => {
  fs.rmSync('frames', { recursive: true, force: true });
  fs.mkdirSync('frames');

  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  // Viewport is already 2x wide; CSS zoom (below) scales the layout up to fill it,
  // so every frame is rendered natively at 750x1624 rather than upscaled.
  const ctx = await browser.newContext({ viewport: { width: W * SCALE, height: H * SCALE }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);

  // Capture frames with timestamps via CDP screencast (page.recordVideo is low quality / wrong size).
  const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', (f) => {
    const file = `frames/${String(n++).padStart(5, '0')}.jpg`;
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 100, maxWidth: W * SCALE, maxHeight: H * SCALE, everyNthFrame: 1 });

  const wait = (ms) => page.waitForTimeout(ms);

  // Zoom the layout 2x and add a white "tap" ripple style (recording only; not in your project).
  await page.addInitScript((scale) => {
    addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.zoom = String(scale);
      const st = document.createElement('style');
      st.textContent = '@keyframes tapr{from{transform:translate(-50%,-50%) scale(.4);opacity:.9}to{transform:translate(-50%,-50%) scale(1.6);opacity:0}}.tapdot{position:fixed;z-index:99999;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;animation:tapr .55s ease-out forwards}';
      document.head.appendChild(st);
    });
  }, SCALE);

  // Tap at coordinates in the 2x space: shows a ripple, then sends a real touch.
  const tap = async (x, y) => {
    await page.evaluate(([x, y, s]) => {
      const d = document.createElement('div'); d.className = 'tapdot';
      d.style.left = x / s + 'px'; d.style.top = y / s + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 700);
    }, [x, y, SCALE]);
    await page.touchscreen.tap(x, y);
  };
  const tapEl = async (selector) => {
    const b = await page.locator(selector).first().boundingBox();
    await tap(b.x + b.width / 2, b.y + b.height / 2);
  };

  // Real touch swipe (right-to-left = next slide) with a visible finger dot.
  const swipe = async (fromX = 640, toX = 130, y = 1050, ms = 380) => {
    await page.evaluate(([x, y, s]) => {
      const d = document.createElement('div'); d.id = 'finger';
      d.style.cssText = 'position:fixed;z-index:99999;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;transform:translate(-50%,-50%);left:' + x / s + 'px;top:' + y / s + 'px';
      document.body.appendChild(d);
    }, [fromX, y, SCALE]);
    const send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await send('touchStart', fromX);
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const x = fromX + (toX - fromX) * (i / steps);
      await send('touchMove', x);
      await page.evaluate(([x, s]) => { document.getElementById('finger').style.left = x / s + 'px'; }, [x, SCALE]);
      await wait(ms / steps);
    }
    await send('touchEnd');
    await page.evaluate(() => { const f = document.getElementById('finger'); f.style.transition = 'opacity .25s'; f.style.opacity = 0; setTimeout(() => f.remove(), 300); });
  };

  // ---- THE SCRIPT: edit this part for each new video ------------------------
  await page.goto(URL);
  await wait(2000);                    // intro entrance
  await swipe(640,130,1050,300); await wait(1500);  // Get discovered
  await swipe(640,130,1050,300); await wait(1500);  // Get paid
  await swipe(640,130,1050,300); await wait(1300);  // Drop as much music
  await swipe(640,130,1050,300); await wait(1500);  // Know who's listening
  await swipe(640,130,1050,300); await wait(1300);  // Connect with your fans
  await swipe(640,130,1050,300); await wait(1500);  // More ways to grow
  await tapEl('.cta'); await wait(700);
  // ---------------------------------------------------------------------------

  await cdp.send('Page.stopScreencast');
  await wait(300);
  await ctx.close(); await browser.close();

  // Build an ffmpeg concat list using the real time between frames (screencast is variable-rate).
  let list = '';
  frames.forEach((f, i) => {
    const d = i < frames.length - 1 ? frames[i + 1].t - f.t : 0.5;
    list += `file '${f.file}'\nduration ${d.toFixed(4)}\n`;
  });
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync('list.txt', list);
  console.log('frames:', frames.length);
})();
