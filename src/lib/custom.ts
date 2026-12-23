// Defaults for the "design your own" cards, used until admin saves their own.
export type CustomCard = { enabled: boolean; price: number; image: string };
export type Custom = { mug: CustomCard; tee: CustomCard };

// price 0 means "Price on request"
export const CUSTOM_DEFAULTS: Custom = {
  mug: { enabled: true, price: 250, image: "/shop/mug-blank.jpg" },
  tee: { enabled: true, price: 0, image: "/shop/tee-blank.svg" },
};
