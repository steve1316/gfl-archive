import type { CSSProperties } from "react";

import type { SxProps, Theme } from "@mui/material";

import { storyBackgroundUrl } from "../../lib/assets";
import type { StoryChapterSummary } from "../../types/story";

/** The card both panes sit in. Clipped rather than hidden, so the phone list's headings can stick to the page as it scrolls. */
export const pane = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2.5, overflow: "clip" } satisfies SxProps<Theme>;

/** The cover art layer both the banner and the thumbnail draw, filling its clipped box. Each adds its own `backgroundSize`. */
export const coverLayer = { position: "absolute", inset: 0, backgroundPosition: "center", backgroundRepeat: "no-repeat" } as const;

/**
 * The inline style for a chapter's cover layer: the art, anchored at its focus point and scaled up around that point.
 * The layer's box clips it, so a zoom of 1 or more always fills the box. With no framing picked, the stylesheet's centre applies.
 *
 * @param chapter The chapter whose cover and framing to draw.
 * @returns The layer's inline style.
 */
export function coverLayerStyle(chapter: StoryChapterSummary): CSSProperties {
	const framing = chapter.coverFraming;
	return {
		backgroundImage: `url("${storyBackgroundUrl(chapter.cover)}")`,
		backgroundPosition: framing?.position,
		transformOrigin: framing?.position,
		transform: framing?.zoom ? `scale(${framing.zoom})` : undefined
	};
}
