const copy = document.getElementById('copy');
const citation = document.getElementById('citation-text');
const feedback = document.querySelector('#citation [role="status"]');
copy.hidden = false;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent.trim());
    feedback.textContent = 'Citation copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Citation selected. Use your device’s Copy command.';
  }
});
