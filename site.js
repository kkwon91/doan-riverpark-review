(() => {
  'use strict';

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#main-nav');
  const closeMenu = () => {
    menu.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', '메뉴 열기');
    menuButton.querySelector('use').setAttribute('href', '#i-menu');
  };
  menuButton.addEventListener('click', () => {
    if (menu.classList.contains('is-open')) return closeMenu();
    menu.classList.add('is-open');
    menuButton.setAttribute('aria-expanded', 'true');
    menuButton.setAttribute('aria-label', '메뉴 닫기');
    menuButton.querySelector('use').setAttribute('href', '#i-close');
  });
  menu.addEventListener('click', closeMenu);
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.masthead') && menu.classList.contains('is-open')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      closeMenu();
      menuButton.focus();
    }
  });
  matchMedia('(min-width:801px)').addEventListener('change', closeMenu);

  const views = [
    { image: 'river', project: '도안리버파크', title: '1단지(5BL)', alt: '수변 산책로 너머로 이어지는 힐스테이트 도안리버파크 주거동 투시도' },
    { image: 'view-3bl', project: '도안리버파크 2차', title: '3단지(2BL)', alt: '도로와 하천 사이에 선 힐스테이트 도안리버파크 2차 3단지 투시도' },
    { image: 'district', project: '도안리버파크', title: '1단지(5BL)', alt: '단지 앞 다리와 수변 녹지를 함께 담은 도안리버파크 파노라마 투시도' },
  ];
  let viewIndex = 0;
  const heroImage = document.querySelector('#hero-image');
  const heroSource = document.querySelector('#hero-pic source');
  const asset = path => window.doanEmbeddedAssets?.[path] ?? path;
  const setView = step => {
    viewIndex = (viewIndex + step + views.length) % views.length;
    const current = views[viewIndex];
    const path = 'assets/site/' + current.image;
    heroSource.srcset = asset(path + '-small.webp');
    heroImage.src = asset(path + '.webp');
    heroImage.alt = current.alt;
    document.querySelector('#hero-project').textContent = current.project;
    document.querySelector('#hero-caption').textContent = current.title;
    document.querySelector('#slide-current').textContent = String(viewIndex + 1).padStart(2, '0');
  };
  document.querySelector('#hero-prev').addEventListener('click', () => setView(-1));
  document.querySelector('#hero-next').addEventListener('click', () => setView(1));

  // 단지를 고르면 조감도와 개요가 한 묶음으로 함께 바뀐다
  const estateTabs = [...document.querySelectorAll('.estate-tab')];
  const pickEstate = (picked, focus) => {
    for (const tab of estateTabs) {
      const active = tab === picked;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    if (focus) picked.focus({ preventScroll: true });
  };
  estateTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => pickEstate(tab));
    tab.addEventListener('keydown', event => {
      const last = estateTabs.length - 1;
      const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index ? index - 1 : last, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      pickEstate(estateTabs[next], true);
    });
  });

  const viewer = document.querySelector('#image-dialog');
  const large = document.querySelector('#image-large');
  for (const trigger of document.querySelectorAll('.open-image')) {
    trigger.addEventListener('click', () => {
      document.querySelector('#image-dialog-title').textContent = trigger.dataset.title;
      large.alt = trigger.querySelector('img').alt;
      large.src = trigger.dataset.image;
      viewer.showModal();
    });
  }
  document.querySelector('#image-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
})();
