(() => {
  'use strict';
  const body = document.body;
  const header = document.querySelector('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 12);
  updateHeader();
  window.addEventListener('scroll', updateHeader, {passive: true});
  const toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.site-nav a').forEach((link) => link.addEventListener('click', () => {
      body.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  document.querySelectorAll('[data-hero-slider]').forEach((slider) => {
    const slides = [...slider.querySelectorAll('[data-hero-slide]')];
    const dots = [...slider.querySelectorAll('[data-hero-dot]')];
    const previousButton = slider.querySelector('[data-hero-prev]');
    const nextButton = slider.querySelector('[data-hero-next]');
    const toggleButton = slider.querySelector('[data-hero-toggle]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const english = document.documentElement.lang?.toLowerCase().startsWith('en');
    const interval = 5800;
    let activeIndex = 0;
    let timer = null;
    let paused = reducedMotion;
    let touchStartX = null;

    if (slides.length < 2) return;

    const restartProgress = () => {
      slider.classList.remove('is-progressing');
      void slider.offsetWidth;
      if (!paused && !document.hidden) slider.classList.add('is-progressing');
    };

    const schedule = () => {
      window.clearTimeout(timer);
      if (paused || document.hidden) return;
      timer = window.setTimeout(() => {
        showSlide(activeIndex + 1);
      }, interval);
    };

    const showSlide = (requestedIndex, moveFocus = false) => {
      activeIndex = (requestedIndex + slides.length) % slides.length;
      slides.forEach((slide, index) => {
        const active = index === activeIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        slide.toggleAttribute('inert', !active);
      });
      dots.forEach((dot, index) => {
        const active = index === activeIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
        dot.tabIndex = active ? 0 : -1;
      });
      if (moveFocus) dots[activeIndex]?.focus();
      restartProgress();
      schedule();
    };

    const setPaused = (shouldPause) => {
      paused = shouldPause;
      slider.classList.toggle('is-paused', paused);
      if (toggleButton) {
        toggleButton.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
        toggleButton.setAttribute('aria-label', paused
          ? (english ? 'Resume autoplay' : 'Automatische Wiedergabe fortsetzen')
          : (english ? 'Pause autoplay' : 'Automatische Wiedergabe pausieren'));
      }
      if (paused) {
        window.clearTimeout(timer);
      } else {
        restartProgress();
        schedule();
      }
    };

    previousButton?.addEventListener('click', () => showSlide(activeIndex - 1));
    nextButton?.addEventListener('click', () => showSlide(activeIndex + 1));
    toggleButton?.addEventListener('click', () => setPaused(!paused));
    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => showSlide(index));
      dot.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        showSlide(index + (event.key === 'ArrowRight' ? 1 : -1), true);
      });
    });

    slider.addEventListener('keydown', (event) => {
      if (event.target.matches('[data-hero-dot]')) return;
      if (event.key === 'ArrowLeft') showSlide(activeIndex - 1);
      if (event.key === 'ArrowRight') showSlide(activeIndex + 1);
    });
    slider.addEventListener('touchstart', (event) => {
      touchStartX = event.changedTouches[0]?.clientX ?? null;
    }, {passive: true});
    slider.addEventListener('touchend', (event) => {
      if (touchStartX === null) return;
      const distance = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      if (Math.abs(distance) > 48) showSlide(activeIndex + (distance < 0 ? 1 : -1));
      touchStartX = null;
    }, {passive: true});
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        slider.classList.remove('is-progressing');
      } else if (!paused) {
        restartProgress();
        schedule();
      }
    });

    if (reducedMotion && toggleButton) toggleButton.hidden = true;
    showSlide(0);
  });

  document.querySelectorAll('.accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion-item');
      const panel = item.querySelector('.accordion-content');
      const wasOpen = item.classList.contains('is-open');
      item.classList.toggle('is-open', !wasOpen);
      trigger.setAttribute('aria-expanded', wasOpen ? 'false' : 'true');
      panel.style.maxHeight = wasOpen ? null : `${panel.scrollHeight}px`;
    });
  });

  document.querySelectorAll('[data-pricing-selector]').forEach((selector) => {
    const tierTabs = [...selector.querySelectorAll('.plan-tier-tab')];
    const tierPanels = [...selector.querySelectorAll('[data-tier-panel]')];
    const findTierTab = (tier) => tierTabs.find((item) => item.dataset.tier === tier);
    const updateTierUrl = (tier) => {
      const url = new URL(window.location.href);
      url.searchParams.set('plan', tier);
      if (!url.hash) url.hash = 'packages';
      window.history.replaceState({ ...window.history.state, geriptvPlan: tier }, '', url);
    };
    const activateTier = (tab, moveFocus = false, updateUrl = false) => {
      if (!tab) return;
      const tier = tab.dataset.tier;
      tierTabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', active ? 'true' : 'false');
        item.tabIndex = active ? 0 : -1;
      });
      tierPanels.forEach((panel) => {
        const active = panel.dataset.tierPanel === tier;
        panel.hidden = !active;
        panel.classList.toggle('is-visible', active);
      });
      if (moveFocus) tab.focus();
      if (updateUrl) updateTierUrl(tier);
    };

    tierTabs.forEach((tab, index) => {
      tab.id = tab.id || `tier-tab-${tab.dataset.tier}`;
      tab.addEventListener('click', () => activateTier(tab, false, true));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tierTabs.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tierTabs.length) % tierTabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tierTabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        activateTier(tierTabs[next], true, true);
      });
    });

		selector.querySelectorAll('[data-duration-jump]').forEach((button) => {
			button.addEventListener('click', () => {
				const panel = button.closest('[data-tier-panel]');
				const card = panel ? [...panel.querySelectorAll('.price-card[data-duration]')].find((item) => item.dataset.duration === button.dataset.durationJump) : null;
				if (!card) return;
				panel.querySelectorAll('[data-duration-jump]').forEach((item) => item.setAttribute('aria-pressed', item === button ? 'true' : 'false'));
				panel.querySelectorAll('.price-card.is-duration-target').forEach((item) => item.classList.remove('is-duration-target'));
				card.classList.add('is-duration-target');
				card.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});
				window.setTimeout(() => card.classList.remove('is-duration-target'), 1500);
			});
		});

    const requestedTier = new URL(window.location.href).searchParams.get('plan');
    activateTier(findTierTab(requestedTier) || tierTabs[0]);
    window.addEventListener('popstate', () => {
      const tier = new URL(window.location.href).searchParams.get('plan');
      activateTier(findTierTab(tier) || tierTabs[0]);
    });
  });

  document.querySelectorAll('[data-nordic-pricing]').forEach((pricing) => {
    const buttons = [...pricing.querySelectorAll('.pricing-device-selector [data-connections]')];
    const dataElement = pricing.querySelector('[data-pricing-packages]');
    let packages = {};
    try {
      packages = JSON.parse(dataElement?.textContent || '{}');
    } catch (error) {
      packages = {};
    }

    const refreshConnections = (value) => {
      const connections = Math.max(1, Math.min(5, Number(value) || 1));
      const selected = packages[String(connections)] || packages[connections] || {};
      pricing.dataset.activeConnections = String(connections);
      buttons.forEach((button) => {
        const active = Number(button.dataset.connections) === connections;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      pricing.querySelectorAll('[data-package-option].is-selected').forEach((item) => item.classList.remove('is-selected'));

      pricing.querySelectorAll('[data-plan-card]').forEach((card) => {
        const plan = selected[card.dataset.planCard];
        if (!plan) return;
        card.querySelectorAll('[data-package-tvs] > span').forEach((tv, index) => {
          tv.hidden = index >= connections;
        });
        const pill = card.querySelector('[data-connection-pill]');
        if (pill) pill.textContent = plan.connection_label || `${connections} Connection${connections === 1 ? '' : 's'}`;

        const rows = [...card.querySelectorAll('.nordic-duration-row[data-duration-index]')];
        rows.forEach((row) => {
          const duration = plan.durations?.[String(row.dataset.durationIndex)] || plan.durations?.[Number(row.dataset.durationIndex)];
          if (!duration) return;
          row.href = duration.url || row.href;
          row.dataset.orderUrl = duration.url || row.dataset.orderUrl;
          row.dataset.connections = String(connections);
          row.dataset.price = duration.price || '';
          row.dataset.durationLabel = duration.label || row.dataset.durationLabel;
          const durationLabel = row.querySelector('[data-duration-label]');
          const price = row.querySelector('[data-price]');
          const oldPrice = row.querySelector('[data-old-price]');
          const oldValue = row.querySelector('[data-old-price-value]');
          const saving = row.querySelector('[data-saving]');
          if (durationLabel) durationLabel.textContent = duration.label || '';
          if (price) price.textContent = `${duration.price || ''} €`;
          if (oldPrice) oldPrice.hidden = !duration.old_price;
          if (oldValue) oldValue.textContent = duration.old_price ? `${duration.old_price} €` : '';
          if (saving) {
            saving.textContent = duration.saving || '';
            saving.hidden = !duration.saving;
          }
        });

        const planButton = card.querySelector('[data-plan-button]');
        const firstDuration = plan.durations?.['0'] || plan.durations?.[0];
        if (planButton && firstDuration) {
          planButton.href = firstDuration.url || planButton.href;
          planButton.dataset.orderUrl = firstDuration.url || planButton.dataset.orderUrl;
          planButton.dataset.connections = String(connections);
          planButton.dataset.price = firstDuration.price || '';
          planButton.dataset.durationLabel = firstDuration.label || planButton.dataset.durationLabel;
        }
      });
    };

    buttons.forEach((button) => button.addEventListener('click', () => refreshConnections(button.dataset.connections)));
    refreshConnections(pricing.dataset.activeConnections || buttons.find((button) => button.classList.contains('is-active'))?.dataset.connections || 1);
  });

  const orderModal = document.querySelector('[data-order-modal]');
  const orderModalDialog = orderModal?.querySelector('.order-modal-dialog');
  const quickOrderForm = orderModal?.querySelector('[data-quick-order-form]');
  let orderModalReturnFocus = null;
  let orderModalCloseTimer = null;

  const setQuickOrderValue = (name, value) => {
    const field = quickOrderForm?.elements.namedItem(name);
    if (field) field.value = value || '';
  };

  const closeOrderModal = () => {
    if (!orderModal || orderModal.hidden) return;
    orderModal.classList.remove('is-open');
    orderModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('order-modal-open');
    window.clearTimeout(orderModalCloseTimer);
    orderModalCloseTimer = window.setTimeout(() => {
      orderModal.hidden = true;
      orderModalReturnFocus?.focus?.({preventScroll: true});
    }, 180);
  };

  const openOrderModal = (card, trigger) => {
    if (!orderModal || !orderModalDialog || !quickOrderForm) {
      window.location.assign(card.dataset.orderUrl);
      return;
    }

    const plan = card.dataset.plan || 'basic';
    const planName = card.dataset.planName || '';
    const duration = card.dataset.duration || '1-month';
    const durationLabel = card.dataset.durationLabel || '';
    const price = card.dataset.price || '';
    const connections = Math.max(1, Math.min(5, Number(card.dataset.connections) || 1));
	const english = document.documentElement.lang?.toLowerCase().startsWith('en');
    const connectionLabel = english ? `${connections} Connection${connections === 1 ? '' : 's'}` : `${connections} Verbindung${connections === 1 ? '' : 'en'}`;
    const summary = `${planName} · ${durationLabel} · ${price} € · ${connectionLabel}`;

    quickOrderForm.dataset.plan = planName;
    quickOrderForm.dataset.duration = durationLabel;
    quickOrderForm.dataset.price = price;
	quickOrderForm.dataset.connections = String(connections);
    setQuickOrderValue('plan_name', planName);
    setQuickOrderValue('plan_slug', plan);
    setQuickOrderValue('duration', durationLabel);
    setQuickOrderValue('duration_slug', duration);
    setQuickOrderValue('price', price);
	setQuickOrderValue('connections', String(connections));
    orderModal.querySelector('[data-order-modal-plan]')?.replaceChildren(document.createTextNode(summary));
    orderModal.querySelector('[data-order-modal-confirmation-plan]')?.replaceChildren(document.createTextNode(summary));
    const fullLink = orderModal.querySelector('[data-order-full-link]');
    if (fullLink) fullLink.href = card.dataset.orderUrl;
    orderModalDialog.classList.remove('tier-modal-basic', 'tier-modal-standard', 'tier-modal-premium', 'tier-modal-vip');
    orderModalDialog.classList.add(`tier-modal-${plan}`);
    document.querySelectorAll('.price-card.is-selected, [data-package-option].is-selected').forEach((item) => item.classList.remove('is-selected'));
    card.classList.add('is-selected');
    quickOrderForm.dispatchEvent(new CustomEvent('geriptv:order-reset'));

    orderModalReturnFocus = trigger || card.querySelector('.plan-choose-button');
    window.clearTimeout(orderModalCloseTimer);
    orderModal.hidden = false;
    orderModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('order-modal-open');
    window.requestAnimationFrame(() => {
      orderModal.classList.add('is-open');
      orderModal.querySelector('.order-modal-close')?.focus({preventScroll: true});
    });
  };

  document.querySelectorAll('.price-card[data-order-url]').forEach((card) => {
    const chooseButton = card.querySelector('.plan-choose-button');
    chooseButton?.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openOrderModal(card, chooseButton);
    });
    card.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a, button, input, select, textarea')) return;
      openOrderModal(card, chooseButton);
    });
  });

  document.querySelectorAll('[data-package-option][data-order-url]').forEach((option) => {
    option.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openOrderModal(option, option);
    });
  });

  orderModal?.querySelectorAll('[data-order-modal-close]').forEach((button) => button.addEventListener('click', closeOrderModal));
  orderModal?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOrderModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...orderModal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter((item) => !item.closest('[hidden]'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.querySelectorAll('[data-order-form]').forEach((form) => {
    const steps = [...form.querySelectorAll('[data-order-step]')];
    const progressRoot = form.closest('[data-order-modal]') || form.closest('.order-form-card') || document;
    const progress = [...progressRoot.querySelectorAll('[data-progress-step]')];
    const nextButton = form.querySelector('[data-order-next]');
    const backButton = form.querySelector('[data-order-back]');
    const whatsappButton = form.querySelector('[data-order-whatsapp]');
    const firstStep = form.querySelector('[data-order-step="1"]');

    const fieldValue = (name) => {
      const field = form.elements.namedItem(name);
      return field ? String(field.value || '').trim() : '';
    };

    const setStep = (number) => {
      steps.forEach((step) => {
        const active = step.dataset.orderStep === String(number);
        step.hidden = !active;
        step.classList.toggle('is-active', active);
      });
      progress.forEach((item) => {
        const active = Number(item.dataset.progressStep) <= number;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-current', Number(item.dataset.progressStep) === number ? 'step' : 'false');
      });
      const activeStep = form.querySelector(`[data-order-step="${number}"]`);
      activeStep?.setAttribute('tabindex', '-1');
      activeStep?.focus({preventScroll: true});
      if (!form.closest('[data-order-modal]')) {
        form.closest('.order-form-card')?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    };

    const updateSummary = () => {
      const summary = {
        name: fieldValue('name'),
        email: fieldValue('email'),
        device: fieldValue('device'),
        app: fieldValue('iptv_app')
      };
      Object.entries(summary).forEach(([key, value]) => {
        const target = form.querySelector(`[data-summary-${key}]`);
        if (target) target.textContent = value || '—';
      });

      if (!whatsappButton) return true;
      const english = document.documentElement.lang?.toLowerCase().startsWith('en');
      const plan = form.dataset.plan || '';
      const duration = form.dataset.duration || '';
      const price = form.dataset.price || '';
	  const connections = form.dataset.connections || fieldValue('connections') || '1';
      const message = english
		? `Hello GER IPTV, I confirm my request.\nPlan: ${plan}\nDuration: ${duration}\nPrice: ${price} €\nConnections: ${connections}\nName: ${summary.name}\nEmail: ${summary.email}\nDevice: ${summary.device}\nIPTV app: ${summary.app}`
		: `Hallo GER IPTV, ich bestätige meine Anfrage.\nPaket: ${plan}\nLaufzeit: ${duration}\nPreis: ${price} €\nVerbindungen: ${connections}\nName: ${summary.name}\nE-Mail: ${summary.email}\nGerät: ${summary.device}\nIPTV App: ${summary.app}`;
      try {
        const url = new URL(whatsappButton.dataset.whatsappBase || whatsappButton.href, window.location.href);
        url.searchParams.set('text', message);
        whatsappButton.href = url.toString();
        return true;
      } catch (error) {
        return false;
      }
    };

    nextButton?.addEventListener('click', () => {
      const requiredFields = [...firstStep.querySelectorAll('[required]')];
      const invalidField = requiredFields.find((field) => !field.checkValidity());
      if (invalidField) {
        invalidField.reportValidity();
        invalidField.focus();
        return;
      }
      updateSummary();
      setStep(2);
    });

    backButton?.addEventListener('click', () => setStep(1));
    whatsappButton?.addEventListener('click', (event) => {
      const requiredFields = [...firstStep.querySelectorAll('[required]')];
      const invalidField = requiredFields.find((field) => !field.checkValidity());
      if (invalidField) {
        event.preventDefault();
        setStep(1);
        invalidField.reportValidity();
        invalidField.focus();
        return;
      }
      if (!updateSummary()) {
        event.preventDefault();
      }
    });
    form.addEventListener('geriptv:order-reset', () => setStep(1));
    form.addEventListener('submit', () => {
      const submitButton = form.querySelector('.order-submit');
      if (!submitButton) return;
      submitButton.disabled = true;
      submitButton.classList.add('is-loading');
      submitButton.setAttribute('aria-busy', 'true');
      submitButton.textContent = document.documentElement.lang?.toLowerCase().startsWith('en') ? 'Sending request…' : 'Anfrage wird gesendet…';
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  });
})();
