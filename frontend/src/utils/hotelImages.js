// Neutral placeholder shown when a hotel has no photo or a photo fails to load.
// We never substitute a stock photo: it would show a different hotel than the one listed.
const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
<rect width="900" height="600" fill="#e9ebee"/>
<g fill="none" stroke="#a3a9b3" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
<rect x="330" y="215" width="240" height="170" rx="18"/>
<circle cx="395" cy="270" r="22"/>
<path d="M340 375l80-75 55 50 40-35 55 55"/>
</g>
</svg>`;

export const HOTEL_IMAGE_PLACEHOLDER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

/** onError handler for hotel <img> tags: swap to the placeholder once. */
export function showImagePlaceholder(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = HOTEL_IMAGE_PLACEHOLDER;
}
