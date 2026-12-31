(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)],
    reduce = matchMedia('(prefers-reduced-motion:reduce)'),
    fine = matchMedia('(hover:hover) and (pointer:fine)');
  const cards = all('article'),
    dialog = $('dialog'),
    dot = $('.dot'),
    word = $('.word'),
    letters = all('h1 span'),
    fig = $('.pad');
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const clamp = (v) => Math.max(0, Math.min(1, v));

  if (!reduce.matches) {
    letters.forEach((el, i) =>
      el.animate(
        [
          { transform: 'translateY(.24em) rotate(5deg)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 560, delay: i * 47, easing: 'cubic-bezier(.23,.95,.28,1)', fill: 'backwards' },
      ),
    );
    for (let [s, t] of [
      ['.dot', 350],
      ['.role', 400],
      ['.slogan', 465],
      ['.figure', 85],
    ])
      $(s).animate(
        [
          { transform: 'translateY(15px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 600, delay: t, easing: 'cubic-bezier(.18,.75,.22,1)', fill: 'backwards' },
      );
  }
  let linePending = false;
  function line() {
    linePending = false;
    const root = document.documentElement;
    $('.rule').style.setProperty(
      '--progress',
      clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight)),
    );
  }
  for (const t of ['scroll', 'resize'])
    window.addEventListener(
      t,
      () => {
        if (!linePending) {
          linePending = true;
          requestAnimationFrame(line);
        }
      },
      { passive: true },
    );
  line();
  let prev = -1;
  word.addEventListener('pointermove', (e) => {
    if (reduce.matches || !fine.matches) return;
    let r = word.getBoundingClientRect(),
      x = clamp((e.clientX - r.left) / r.width);
    if (Math.abs(x - prev) < 0.01) return;
    prev = x;
    emit('sweep', (x - 0.5) * 2);
    letters.forEach((el, i) => {
      let d = (i + 0.5) / 7 - x,
        amp = Math.exp(-d * d * 60);
      el.style.transition = 'transform .23s cubic-bezier(.2,.9,.4,1.1),color .24s';
      el.style.transform = 'translateY(' + -0.115 * amp + 'em) rotate(' + d * amp * 75 + 'deg)';
      el.style.color = amp > 0.87 ? 'var(--red)' : '';
    });
  });
  word.onpointerleave = () => {
    prev = -1;
    letters.forEach((el, i) => {
      el.style.transition = 'transform .55s cubic-bezier(.2,1.65,.34,1),color .3s';
      el.style.transform = el.style.color = '';
    });
  };
  let lastShot = -1e4;
  dot.onclick = () => {
    if (performance.now() - lastShot < 580) return;
    lastShot = performance.now();
    if (reduce.matches) {
      fig.click();
      return;
    }
    const a = dot.getBoundingClientRect(),
      b = fig.getBoundingClientRect(),
      x = a.x + a.width / 2,
      y = a.y + a.height / 2,
      X = b.x + b.width * 0.5,
      Y = b.y + b.height * 0.5,
      H = Math.min(innerWidth * 0.125, 128);
    dot.animate([{ scale: 1 }, { scale: 0.45 }, { scale: 1.65 }, { scale: 1 }], { duration: 520 });
    for (let i = 0; i < 35; i++) {
      const node = document.createElement('i');
      node.className = 'spark';
      node.style.background = ['#c23920', '#f25a37', '#9b2514'][i % 3];
      document.body.append(node);
      const phase = i / 34,
        frames = [];
      for (let n = 0; n <= 28; n++) {
        const t = n / 28,
          h = Math.sin(t * Math.PI),
          a = phase * 5.3 + t * 6.28;
        const xx = x + (X - x) * t + h * (Math.sin(a) * H * 0.46 + (Y - y) * 0.12);
        const yy = y + (Y - y) * t + h * (Math.cos(a) * H * 0.47 - H * 0.74);
        frames.push({
          transform:
            'translate(' +
            xx +
            'px,' +
            yy +
            'px) rotate(' +
            (t * 290 + phase * 126) +
            'deg) scale(' +
            (0.02 + Math.pow(h, 0.62) * (1 + phase * 0.32)) +
            ')',
          opacity: Math.min(1, h * 5),
        });
      }
      const animation = node.animate(frames, {
        duration: 665,
        delay: i * 7.5,
        fill: 'both',
        easing: 'cubic-bezier(.28,.04,.73,.98)',
      });
      animation.onfinish = () => node.remove();
    }
    letters.forEach((el, i) =>
      el.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(-.085em) rotate(-4deg)' },
          { transform: 'none' },
        ],
        { duration: 430, delay: 36 * (6 - i) },
      ),
    );
    setTimeout(() => emit('spark'), 485);
  };
  const entry = new IntersectionObserver(
    (items) =>
      items.forEach((o) => {
        if (o.isIntersecting) {
          entry.unobserve(o.target);
          if (!reduce.matches)
            o.target.animate(
              [
                { opacity: 0, transform: 'perspective(950px) translateY(48px) rotateX(-12deg)' },
                { opacity: 1, transform: 'none' },
              ],
              {
                duration: 680,
                delay: cards.indexOf(o.target) * 90,
                easing: 'cubic-bezier(.19,.85,.22,1)',
                fill: 'backwards',
              },
            );
        }
      }),
    { threshold: 0.12 },
  );
  function reset(el) {
    el.classList.remove('lit');
    for (let k of ['--x', '--y', '--on']) el.style.removeProperty(k);
  }
  function flip(el, open) {
    const btn = el.querySelector('.more'),
      panel = el.querySelector('.rear');
    reset(el);
    el.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('span').textContent = open ? '收起' : '详情';
    panel.inert = !open;
    el.querySelector('.front').inert = open;
    if (open) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight)
        el.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'instant' : 'smooth' });
    }
  }
  cards.forEach((el) => {
    entry.observe(el);
    const more = el.querySelector('.more');
    el.addEventListener('pointermove', (e) => {
      if (
        !fine.matches ||
        e.pointerType === 'touch' ||
        el.classList.contains('open') ||
        e.target.closest('.more')
      )
        return reset(el);
      const r = el.getBoundingClientRect();
      el.classList.add('lit');
      el.style.setProperty('--on', 1);
      if (!reduce.matches) {
        el.style.setProperty('--x', clamp((e.clientX - r.left) / r.width) * 2 - 1);
        el.style.setProperty(
          '--y',
          clamp((e.clientY - r.top) / el.querySelector('.tilt').offsetHeight) * 2 - 1,
        );
      }
    });
    el.addEventListener('pointerleave', () => reset(el));
    el.addEventListener('pointercancel', () => reset(el));
    if (more.matches('button'))
      more.onclick = () => {
        let opening = !el.classList.contains('open');
        cards.filter((c) => c !== el && c.classList.contains('open')).forEach((c) => flip(c, false));
        flip(el, opening);
      };
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dialog.open) {
      const c = $('article.open');
      if (c) {
        flip(c, false);
        c.querySelector('.more').focus({ preventScroll: true });
      }
    }
  });
  const rail = $('.slot'),
    mask = $('.mask'),
    target = $('.distract'),
    undo = $('.undo'),
    whole = $('.blockAll'),
    turn = $('.turn'),
    story = $('.story');
  let mode = 'off';
  const guidance = {
    off: '点选「为你推荐」，试试原位屏蔽。',
    overlay: '推荐栏已被遮罩覆盖。试试「下一篇」。',
    blur: '推荐内容已模糊，无法操作。',
    transparent: '内容保留原貌，但点击推荐栏不会生效。',
    page: '整页访问被拦截，浏览器显示受限页。',
  };
  function label() {
    const { width, height } = rail.getBoundingClientRect();
    mask.textContent =
      mode === 'overlay' && width >= 40 && height >= 16
        ? width > 115
          ? '此区域已被限制'
          : '已限制'
        : '';
  }
  new ResizeObserver(label).observe(rail);
  function update(next) {
    mode = next;
    const block = next !== 'off',
      page = mode === 'page';
    dialog.dataset.mode = mode;
    target.disabled = block;
    target.inert = block;
    $('.reading').hidden = page;
    $('.stopped').hidden = !page;
    $('.guide').textContent = guidance[mode];
    undo.disabled = !block;
    whole.disabled = page;
    all('[data-mask]').forEach((b) => {
      b.disabled = page;
      b.setAttribute('aria-pressed', String(b.dataset.mask === mode));
    });
    label();
  }
  function resetPreview() {
    story.classList.remove('second');
    $('.num').textContent = '01';
    $('.note').textContent = '日落前的山谷';
    turn.textContent = '下一篇 →';
    update('off');
  }
  function preview() {
    resetPreview();
    dialog.showModal();
    dialog.scrollTop = 0;
    label();
  }
  all('[data-demo]').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        preview();
      }),
  );
  $('.x').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    let r = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      dialog.close();
  };
  target.onclick = () => {
    if (mode !== 'off') return;
    update('overlay');
    $('[data-mask=overlay]').focus({ preventScroll: true });
  };
  all('[data-mask]').forEach((b) => (b.onclick = () => update(b.dataset.mask)));
  whole.onclick = () => {
    update('page');
    undo.focus({ preventScroll: true });
  };
  undo.onclick = () => {
    update('off');
    target.focus({ preventScroll: true });
  };
  turn.onclick = () => {
    const second = story.classList.toggle('second');
    $('.num').textContent = second ? '02' : '01';
    $('.note').textContent = second ? '蓝调时刻' : '日落前的山谷';
    turn.textContent = second ? '← 上一篇' : '下一篇 →';
  };
  let deepLink = ['#anchor', '#demo'].includes(location.hash);
  dialog.addEventListener('close', () => {
    if (deepLink) {
      deepLink = false;
      $('#works').scrollIntoView({ behavior: 'instant' });
      $('.focus .mainlink').focus({ preventScroll: true });
    }
  });
  if (deepLink) preview();
  if (location.hash === '#hatch') $('.hatch').scrollIntoView({ block: 'center', behavior: 'instant' });
  window.addEventListener('pageshow', () => cards.forEach(reset));
})();
