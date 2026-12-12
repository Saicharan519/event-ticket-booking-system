export const EASE_MARQUEE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SPRING_PILL = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
};

export const PAGE_VARIANTS = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_MARQUEE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.18, ease: EASE_MARQUEE },
  },
};

export const HERO_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay, ease: EASE_MARQUEE },
  }),
};
