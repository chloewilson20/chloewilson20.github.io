/*
  FLAME Circle application scripts (/apply/ pages).

  MODE SWITCH: change CONFIG.mode from 'demo' to 'live' only after FLAME approves the
  launch items listed in apply-review/README.md. In demo mode nothing is sent or saved
  anywhere, and demo-only labels and tools are shown. In live mode the form posts to
  CONFIG.endpoint, the demo labels are removed, and the form is only available during
  the application window (CONFIG.windowStart to CONFIG.windowEnd).

  Privacy rules this file follows: answers are never put in a URL, never written to
  storage, and never passed to analytics. The only thing stored is a one-word receipt
  flag ("demo" or "live") in sessionStorage so the confirmation page knows a
  submission succeeded.
*/
(() => {
  'use strict';

  const CONFIG = {
    mode: 'demo',                              // 'demo' | 'live'
    endpoint: '',                              // live: your form service URL (see README); empty means not set up
    windowStart: '2027-01-01',                 // live mode only: the form opens on this date (visitor's local date)
    windowEnd: '2027-01-31',                   // live mode only: and closes after this date
    confirmationUrl: '/final-project/apply/confirmation.html',
    demoDelayMs: 900,
    receiptKey: 'flameApplyReceipt',
    contactEmail: 'helloflamecommunity@gmail.com'
  };
  const isDemo = CONFIG.mode === 'demo';

  /* Demo-only labels and tools disappear in live mode */
  if (!isDemo) document.querySelectorAll('[data-demo-only]').forEach(el => el.remove());

  /* Mobile menu: Escape closes it and returns focus to the Menu button */
  const menu = document.querySelector('details.mobile');
  if (menu) {
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }

  const form = document.getElementById('application-form');
  if (form) {
    const today = new Date().toLocaleDateString('en-CA');   // YYYY-MM-DD in the visitor's time zone
    const closed = !isDemo && (today < CONFIG.windowStart || today > CONFIG.windowEnd);
    if (closed) {
      form.hidden = true;
      document.getElementById('window-closed').hidden = false;
    } else {
      initForm(form);
    }
  }
  if (document.querySelector('[data-state="received"]')) initConfirmation();

  /* ---------- Application form ---------- */
  function initForm(form) {
    const summary = document.getElementById('error-summary');
    const summaryList = summary.querySelector('ul');
    const status = document.getElementById('submit-status');
    const submitButton = form.querySelector('[type="submit"]');
    const simulateError = document.getElementById('demo-error');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    let submitting = false;

    const questions = [...form.querySelectorAll('.q[data-kind]')];

    function controls(q) {
      return [...q.querySelectorAll('input, select, textarea')];
    }

    /* Returns an error message, or '' when the answer is fine */
    function check(q) {
      const kind = q.dataset.kind;
      const required = q.hasAttribute('data-required');
      const msg = key => q.dataset[key];
      const inputs = controls(q);
      if (kind === 'radio' || kind === 'checks') {
        const picked = inputs.filter(input => input.checked).length;
        if (required && picked === 0) return msg('msgRequired');
        const max = Number(q.dataset.max || 0);
        if (max && picked > max) return msg('msgMax');
        return '';
      }
      if (kind === 'single') {
        return required && !inputs[0].checked ? msg('msgRequired') : '';
      }
      const value = inputs[0].value.trim();
      if (!value) return required ? msg('msgRequired') : '';
      if (kind === 'email' && !emailPattern.test(value)) return msg('msgInvalid');
      if (kind === 'url') {
        try {
          const url = new URL(value);
          if (url.protocol !== 'http:' && url.protocol !== 'https:') return msg('msgInvalid');
        } catch {
          return msg('msgInvalid');
        }
      }
      return '';
    }

    function showError(q, message) {
      const slot = q.querySelector('.field-error');
      q.classList.toggle('has-error', Boolean(message));
      slot.hidden = !message;
      slot.textContent = message ? 'Error: ' + message : '';
      if (!q.querySelector('fieldset')) {
        const input = controls(q)[0];
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }

    function validateOne(q) {
      const message = check(q);
      showError(q, message);
      return message;
    }

    /* Errors appear when someone leaves a field, and clear as soon as it is fixed */
    form.addEventListener('focusout', event => {
      const q = event.target.closest('.q[data-kind]');
      if (!q || q.contains(event.relatedTarget)) return;
      if (q.dataset.kind === 'single') return;
      validateOne(q);
    });
    form.addEventListener('input', event => {
      const q = event.target.closest('.q[data-kind]');
      if (q && q.classList.contains('has-error')) validateOne(q);
    });
    form.addEventListener('change', event => {
      const q = event.target.closest('.q[data-kind]');
      if (!q) return;
      if (q.dataset.max || q.classList.contains('has-error')) validateOne(q);
      updateCounts();
    });

    /* Suggested length counters: guidance only, never blocking */
    const counted = [...form.querySelectorAll('textarea[data-suggest]')];
    function updateCounts() {
      for (const area of counted) {
        const words = area.value.trim() ? area.value.trim().split(/\s+/).length : 0;
        const [low, high] = area.dataset.suggest.split('-');
        area.closest('.q').querySelector('.counter').textContent =
          words + (words === 1 ? ' word' : ' words') + '. Suggested length: ' + low + ' to ' + high + '.';
      }
      for (const q of form.querySelectorAll('.q[data-max]')) {
        const note = q.querySelector('.selected-count');
        if (note) {
          const n = controls(q).filter(input => input.checked).length;
          note.textContent = n + ' of ' + q.dataset.max + ' selected.';
        }
      }
    }
    form.addEventListener('input', updateCounts);
    updateCounts();

    function focusControl(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ block: 'center' });
      el.focus();
    }

    function showSummary(problems) {
      summaryList.textContent = '';
      for (const { q, message } of problems) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        const target = controls(q)[0].id;
        link.href = '#' + target;
        link.textContent = message;
        link.addEventListener('click', event => {
          event.preventDefault();
          focusControl(target);
        });
        item.append(link);
        summaryList.append(item);
      }
      summary.hidden = false;
      summary.focus();
      summary.scrollIntoView({ block: 'start' });
    }

    function clearFeedback() {
      summary.hidden = true;
      status.hidden = true;
    }

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    async function send() {
      if (isDemo) {
        await wait(CONFIG.demoDelayMs);          // demo: no network request is made
        if (simulateError && simulateError.checked) throw new Error('Simulated demo error');
        return;
      }
      if (!CONFIG.endpoint) throw new Error('No form endpoint is set');
      const body = new URLSearchParams(new FormData(form)).toString();
      const response = await fetch(CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
        body
      });
      if (!response.ok) throw new Error('Submission failed: ' + response.status);
    }

    function setBusy(busy) {
      submitting = busy;
      submitButton.disabled = busy;
      submitButton.textContent = busy ? 'Submitting…' : 'Submit application';
      form.setAttribute('aria-busy', busy ? 'true' : 'false');
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting) return;
      clearFeedback();
      const problems = [];
      for (const q of questions) {
        const message = validateOne(q);
        if (message) problems.push({ q, message });
      }
      if (problems.length) {
        showSummary(problems);
        return;
      }
      setBusy(true);
      try {
        await send();
      } catch {
        setBusy(false);
        status.hidden = false;
        status.focus();                           // answers stay in the form so nothing is lost
        return;
      }
      try {
        sessionStorage.setItem(CONFIG.receiptKey, isDemo ? 'demo' : 'live');
        location.assign(CONFIG.confirmationUrl);
      } catch {
        location.assign(CONFIG.confirmationUrl + '#received');
      }
    });

    /* Demo-only: fill the form with obviously fictional sample answers */
    const fillButton = document.getElementById('demo-fill');
    if (fillButton) {
      fillButton.addEventListener('click', () => {
        const text = {
          name: 'Sample Applicant',
          email: 'sample.applicant@example.com',
          path: 'I took a community class after a friend showed me her shop. I now practice MIG welding on weekends and I am exploring sculpture.',
          why: 'I want to meet women who weld and make art. I would like to learn how others balance work, practice, and sharing their projects.',
          helped: 'I showed a classmate how to set up her helmet and checked her work with her. I asked questions so she could find the answer herself.',
          contribution: 'I could share a beginner’s view of my first projects and swap a list of local classes.',
          story: 'The first bead I laid was crooked, but it taught me to slow down. I would share it as a short photo series.',
          note: 'Mountain time. Evenings work best.',
          profileLink: 'https://example.com/sample-portfolio'
        };
        for (const [name, value] of Object.entries(text)) form.elements[name].value = value;
        const choose = (name, values) => {
          for (const input of form.querySelectorAll('[name="' + name + '"]')) {
            input.checked = values.includes(input.value);
          }
        };
        choose('stage', ['learning']);
        choose('areas', ['fabrication', 'metal-arts']);
        choose('support', ['mentor', 'peers']);
        choose('gathering', ['occasional']);
        choose('time', ['few']);
        choose('commitment', ['agreed']);
        form.elements.followers.value = '';
        for (const q of questions) showError(q, '');
        clearFeedback();
        updateCounts();
      });
    }
  }

  /* ---------- Confirmation page ---------- */
  function initConfirmation() {
    const received = document.querySelector('[data-state="received"]');
    const none = document.querySelector('[data-state="none"]');
    let receipt = '';
    try { receipt = sessionStorage.getItem(CONFIG.receiptKey) || ''; } catch { /* storage unavailable */ }
    const fromHash = location.hash === '#received';
    const preview = isDemo && new URLSearchParams(location.search).get('preview') === 'demo';
    /* The production confirmation only appears after a successful submission */
    const success = receipt === 'live' || (isDemo && receipt === 'demo') || fromHash || preview;
    if (!success) return;
    received.hidden = false;
    none.hidden = true;
    document.title = 'Application received | FLAME';
    received.querySelector('h1').focus();
  }
})();
