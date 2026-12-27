/**
 * Downloads an image file cleanly using Blob fetch (falls back to anchor download).
 */
export async function downloadGalleryImage(
  imageUrl: string,
  filenameHint?: string
): Promise<void> {
  if (!imageUrl) return;

  const urlClean = imageUrl.split('?')[0].split('#')[0];
  const urlBase = urlClean.split('/').pop() || 'photo.jpg';
  const extMatch = urlBase.match(/\.(jpe?g|png|webp|gif)$/i);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.jpg';

  const safeHint = filenameHint
    ? filenameHint
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
    : '';

  const filename = safeHint ? `bala-bhegade-${safeHint}${ext}` : urlBase;

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
