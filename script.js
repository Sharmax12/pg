(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  const year = document.querySelector('#year');
  const form = document.querySelector('#waitlist-form');
  const formNote = document.querySelector('#waitlist-status');
  const submitButton = form?.querySelector('button[type="submit"]');

  if (year) year.textContent = String(new Date().getFullYear());

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
        menuButton.focus();
      }
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
    }));
  }

  if (form && formNote && submitButton) {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      if (['localhost', '127.0.0.1', ''].includes(window.location.hostname)) {
        formNote.textContent = 'Waitlist registration is available on the deployed website.';
        return;
      }
      const formData = new FormData(form);
      if (formData.get('bot-field')) return;

      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      formNote.textContent = 'Joining the list…';
      formNote.setAttribute('role', 'status');
      formNote.style.color = '';

      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(formData).toString()
        });
        if (!response.ok) {
          throw new Error('We could not complete your signup. Please try again.');
        }

        window.location.href = '/thanks.html';
      } catch (error) {
        formNote.textContent = error instanceof Error
          ? error.message
          : 'We could not complete your signup. Please try again.';
        formNote.style.color = '#f4a6a6';
      } finally {
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
      }
    });
  }
})();
