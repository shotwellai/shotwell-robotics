const button = document.querySelector('.copy-email');
const address = button.querySelector('span');
const status = document.querySelector('.email [role="status"]');
let reset;

button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(address.textContent);
    status.textContent = 'Email copied';
  } catch {
    // Let the visitor copy manually if the browser blocks clipboard access.
    window.getSelection().selectAllChildren(address);
    status.textContent = 'Address selected';
  }
  clearTimeout(reset);
  reset = setTimeout(() => { status.textContent = ''; }, 2000);
});
