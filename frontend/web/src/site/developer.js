const status = document.querySelector('.developer-copy-status');
document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
      button.firstChild.textContent = 'Copied ';
      status.textContent = 'Copied to clipboard.';
      setTimeout(() => { button.firstChild.textContent = 'Copy '; }, 2000);
    } catch {
      status.textContent = 'Could not copy. Select the text and copy it manually.';
    }
  });
});
