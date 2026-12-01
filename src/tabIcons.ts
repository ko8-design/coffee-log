export const TAB_ICONS = ['bag', 'book', 'star', 'grinder'] as const;

export type TabIconName = (typeof TAB_ICONS)[number];
