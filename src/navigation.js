export function getAdjacentCardIndex(cards, activeCardId, direction) {
  if (!Array.isArray(cards) || cards.length === 0) return -1;
  const currentIndex = Math.max(0, cards.findIndex((card) => card.id === activeCardId));
  const offset = direction === 'next' ? 1 : -1;
  return Math.min(cards.length - 1, Math.max(0, currentIndex + offset));
}
