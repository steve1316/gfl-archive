/**
 * The first row the doll, enemy and HOC pages share: the hero beside the Animations card. The card's column is the kit's `ANIMATIONS_COLUMN_WIDTH`,
 * the same width AK uses, so both sites line up.
 */

import type { SxProps, Theme } from "@mui/material";
import { ANIMATIONS_COLUMN_WIDTH } from "archive-kit";

/** The Animations card's column, the kit's fixed width from a medium screen up. Below md it is a grid fraction like the cards around it. */
export const ANIMATIONS_COLUMN_SX = { width: { md: ANIMATIONS_COLUMN_WIDTH.md, lg: ANIMATIONS_COLUMN_WIDTH.lg } } satisfies SxProps<Theme>;

/** The hero grows into whatever the Animations column leaves. Its floor keeps the next card from also fitting in that first row. */
export const HERO_BESIDE_ANIMATIONS_SX = { minWidth: { md: "55%" } } satisfies SxProps<Theme>;

/**
 * The Animations card beside the hero, dropped by the hero's top padding so its top edge lines up with the portrait. It still ends level with the
 * hero, so its stage can take the slack.
 */
export const ANIMATIONS_BESIDE_HERO_SX = { mt: { md: 3 }, height: { md: "calc(100% - 24px)" } } satisfies SxProps<Theme>;
