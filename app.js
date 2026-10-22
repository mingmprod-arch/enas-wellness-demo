(() => {
  'use strict';

  const init = () => {
    const isChinese = document.documentElement.lang.toLowerCase().startsWith('zh');
    const copy = isChinese ? {
      results: count => `顯示 ${count} 篇分享`,
      incomplete: '請完成全部 6 條問題，再查看你的生活習慣整理。',
      steady: '你的答案未有指出經常出現的困擾，但這不能排除任何健康問題。可以繼續留意日常作息與身體感受；如有持續不適，請向合適的醫護專業人員查詢。',
      video: '播放健康分享影片',
      copied: '已複製連結',
      copyFailed: '暫時未能複製，請使用瀏覽器複製網址。'
    } : {
      results: count => `${count} article${count === 1 ? '' : 's'} shown`,
      incomplete: 'Please answer all 6 questions to view your lifestyle reflections.',
      steady: 'Your answers did not highlight frequent concerns, but this does not rule out any health concern. Continue noticing your routines and how you feel. If discomfort persists, speak with an appropriate healthcare professional.',
      video: 'Play health video',
      copied: 'Link copied',
      copyFailed: 'Unable to copy. Please copy the address from your browser.'
    };

    const menuToggle = document.querySelector('[data-menu-toggle]');
    const navigation = document.getElementById('site-navigation');
    const dropdowns = [...document.querySelectorAll('details.dropdown')];

    const closeNavigation = () => {
      navigation?.classList.remove('is-open');
      menuToggle?.setAttribute('aria-expanded', 'false');
    };

    if (menuToggle && navigation) {
      menuToggle.setAttribute('aria-controls', navigation.id);
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.addEventListener('click', () => {
        const open = menuToggle.getAttribute('aria-expanded') !== 'true';
        navigation.classList.toggle('is-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
      });
      navigation.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest('a[href]')) {
          closeNavigation();
          dropdowns.forEach(dropdown => { dropdown.open = false; });
        }
      });
    }

    dropdowns.forEach(dropdown => {
      dropdown.addEventListener('toggle', () => {
        if (dropdown.open) {
          dropdowns.forEach(other => {
            if (other !== dropdown) other.open = false;
          });
        }
      });
    });

    document.addEventListener('click', event => {
      if (!(event.target instanceof Node)) return;
      dropdowns.forEach(dropdown => {
        if (!dropdown.contains(event.target)) dropdown.open = false;
      });
      if (navigation && menuToggle && !navigation.contains(event.target) && !menuToggle.contains(event.target)) {
        closeNavigation();
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const focusedDropdown = dropdowns.find(dropdown => dropdown.open && dropdown.contains(document.activeElement));
      dropdowns.forEach(dropdown => { dropdown.open = false; });
      if (focusedDropdown) focusedDropdown.querySelector('summary')?.focus();
      if (menuToggle?.getAttribute('aria-expanded') === 'true') {
        closeNavigation();
        menuToggle.focus();
      }
    });

    const articles = [...document.querySelectorAll('[data-article]')];
    const filters = [...document.querySelectorAll('[data-filter]')];
    const search = document.querySelector('[data-blog-search]');
    const filterStatus = document.querySelector('[data-filter-status]');
    const emptyState = document.querySelector('[data-empty-state]');
    let activeFilter = 'all';

    const filterArticles = () => {
      const query = (search?.value || '').trim().toLocaleLowerCase();
      let visible = 0;
      articles.forEach(article => {
        const matchesCategory = activeFilter === 'all' || article.dataset.category === activeFilter;
        const matchesSearch = !query || article.textContent.toLocaleLowerCase().includes(query);
        article.hidden = !(matchesCategory && matchesSearch);
        if (!article.hidden) visible += 1;
      });
      filters.forEach(button => {
        const selected = button.dataset.filter === activeFilter;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-active', selected);
      });
      if (filterStatus) filterStatus.textContent = copy.results(visible);
      if (emptyState) emptyState.hidden = visible !== 0;
    };

    filters.forEach(button => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.filter || 'all';
        filterArticles();
      });
    });
    search?.addEventListener('input', filterArticles);
    if (articles.length) filterArticles();

    const form = document.getElementById('wellbeing-form');
    const result = document.getElementById('check-result');
    const resultTopics = result?.querySelector('[data-result-topics]');
    const formError = document.querySelector('[data-form-error]');

    const showFormError = () => {
      if (formError) {
        formError.textContent = copy.incomplete;
        formError.hidden = false;
      }
    };

    if (form instanceof HTMLFormElement && result && resultTopics) {
      const questions = [...form.querySelectorAll('[data-question]')];
      result.setAttribute('tabindex', '-1');
      form.addEventListener('invalid', showFormError, true);
      form.addEventListener('change', () => {
        result.hidden = true;
        resultTopics.replaceChildren();
        if (formError && questions.every(question => question.querySelector('input[type="radio"]:checked'))) {
          formError.hidden = true;
        }
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        const answers = questions.map(question => ({
          question,
          selected: question.querySelector('input[type="radio"]:checked')
        }));
        if (answers.length !== 6 || answers.some(answer => !answer.selected) || !form.checkValidity()) {
          showFormError();
          form.reportValidity();
          return;
        }

        if (formError) formError.hidden = true;
        resultTopics.replaceChildren();
        const frequent = answers.filter(answer => Number(answer.selected.value) >= 2);
        const topicsSeen = new Set();
        frequent.forEach(({ question }) => {
          const topic = question.dataset.topic || '';
          const reflection = question.dataset.reflection || '';
          if (topicsSeen.has(topic)) return;
          topicsSeen.add(topic);
          const item = document.createElement(/^(UL|OL)$/.test(resultTopics.tagName) ? 'li' : 'p');
          const heading = document.createElement('strong');
          heading.textContent = topic;
          item.append(heading, document.createTextNode(` — ${reflection}`));
          resultTopics.append(item);
        });
        if (!frequent.length) {
          const item = document.createElement(/^(UL|OL)$/.test(resultTopics.tagName) ? 'li' : 'p');
          item.textContent = copy.steady;
          resultTopics.append(item);
        }
        result.hidden = false;
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: 'start', behavior: 'auto' });
      });
      form.addEventListener('reset', () => {
        result.hidden = true;
        resultTopics.replaceChildren();
        if (formError) formError.hidden = true;
      });
      document.querySelectorAll('[data-check-reset]').forEach(button => {
        button.addEventListener('click', event => {
          event.preventDefault();
          form.reset();
          questions[0]?.querySelector('input[type="radio"]')?.focus();
        });
      });
    }

    document.querySelectorAll('[data-print-result]').forEach(button => {
      button.addEventListener('click', () => window.print());
    });

    document.querySelectorAll('[data-video]').forEach(button => {
      button.addEventListener('click', () => {
        const id = button.dataset.video || '';
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        const iframe = document.createElement('iframe');
        iframe.className = 'video-embed';
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
        iframe.title = button.dataset.videoTitle || copy.video;
        iframe.width = '560';
        iframe.height = '315';
        iframe.loading = 'lazy';
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        button.replaceWith(iframe);
        iframe.focus();
      }, { once: true });
    });

    document.querySelectorAll('[data-share]').forEach(button => {
      button.addEventListener('click', async () => {
        const feedback = document.querySelector('[data-share-status]');
        let message;
        try {
          if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(window.location.href);
          message = copy.copied;
        } catch {
          message = copy.copyFailed;
        }
        if (feedback) {
          feedback.setAttribute('role', 'status');
          feedback.textContent = message;
        } else {
          button.textContent = message;
        }
      });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
