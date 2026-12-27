// Turns the light markup used in the data files into HTML:
// **bold**, *emphasis*, `code` and [link](url).
const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function richTextToHtml(text: string): string {
  return text
    .split(pattern)
    .map((part) => {
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        const newTab = link[2].startsWith('http') ? ' target="_blank" rel="noopener"' : '';
        return `<a class="link" href="${escapeHtml(link[2])}"${newTab}>${escapeHtml(link[1])}</a>`;
      }
      if (part.startsWith('**') && part.length > 4) return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
      if (part.startsWith('`') && part.length > 2) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      if (part.startsWith('*') && part.length > 2) return `<em>${escapeHtml(part.slice(1, -1))}</em>`;
      return escapeHtml(part);
    })
    .join('');
}
