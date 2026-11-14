const cards = [...document.querySelectorAll('.photo')];
const dialog = document.querySelector('#viewer');
const image = document.querySelector('#viewer-image');
const search = document.querySelector('#search');
const selectedButton = document.querySelector('#selected');
const archiveButton = document.querySelector('#archive');
const moreButton = document.querySelector('#show-all');
let collection = 'selected';
let visible = [];
let current = 0;

const normalized = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

function filter() {
  const query = normalized(search.value.trim());
  visible = cards.filter(card => {
    // Searching always spans the whole archive, not just the opening selection.
    const included = (query || collection === 'archive' || card.dataset.selected === 'true')
      && normalized(card.querySelector('a').dataset.caption).includes(query);
    card.hidden = !included;
    return included;
  });
  selectedButton.setAttribute('aria-pressed', String(collection === 'selected' && !query));
  archiveButton.setAttribute('aria-pressed', String(collection === 'archive' || Boolean(query)));
  document.querySelector('#results').textContent = `${visible.length} photograph${visible.length === 1 ? '' : 's'}${query ? ' matching your search' : ''}`;
  document.querySelector('#empty').hidden = visible.length !== 0;
  moreButton.hidden = collection === 'archive' || Boolean(query);
}

function changeCollection(value) {
  collection = value;
  search.value = '';
  filter();
}

function showPhoto(index) {
  current = index;
  const card = visible[current];
  const link = card.querySelector('a');
  const thumbnail = card.querySelector('img');
  document.querySelector('#image-error').hidden = true;
  image.alt = thumbnail.alt;
  image.width = thumbnail.width;
  image.height = thumbnail.height;
  image.src = link.href;
  document.querySelector('#image-fallback').href = link.href;
  document.querySelector('#viewer-title').textContent = thumbnail.alt;
  document.querySelector('#viewer-caption').textContent = link.dataset.caption;
  document.querySelector('#viewer-position').textContent = `${String(current + 1).padStart(3, '0')} / ${String(visible.length).padStart(3, '0')}`;
  document.querySelector('#previous').disabled = current === 0;
  document.querySelector('#next').disabled = current === visible.length - 1;
}

document.querySelector('.tools').hidden = false;
filter();
selectedButton.addEventListener('click', () => changeCollection('selected'));
archiveButton.addEventListener('click', () => changeCollection('archive'));
moreButton.addEventListener('click', () => {
  changeCollection('archive');
  archiveButton.focus();
});
search.addEventListener('input', filter);
document.querySelector('#clear-search').addEventListener('click', () => {
  search.value = '';
  filter();
  search.focus();
});
document.querySelector('.photographs').addEventListener('click', event => {
  const link = event.target.closest('.photo-link');
  // Preserve new-tab/save-link gestures and a usable no-JS image link.
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showPhoto(visible.indexOf(link.closest('.photo')));
  dialog.showModal();
});
document.querySelector('#previous').addEventListener('click', () => { if (current > 0) showPhoto(current - 1); });
document.querySelector('#next').addEventListener('click', () => { if (current + 1 < visible.length) showPhoto(current + 1); });
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' && current > 0) { event.preventDefault(); showPhoto(current - 1); }
  if (event.key === 'ArrowRight' && current + 1 < visible.length) { event.preventDefault(); showPhoto(current + 1); }
});
image.addEventListener('error', () => { document.querySelector('#image-error').hidden = false; });
dialog.addEventListener('close', () => { image.removeAttribute('src'); });
