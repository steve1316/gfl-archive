import type { SxProps, Theme } from "@mui/material";

/** The card both panes sit in. Clipped rather than hidden, so the phone list's headings can stick to the page as it scrolls. */
export const pane = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2.5, overflow: "clip" } satisfies SxProps<Theme>;

/**
 * The desktop panes: pinned below the navbar with the page's top padding above and the same again below, and exactly that tall, so both
 * panes end level and the page never scrolls. Each pane scrolls inside itself. Only desktop widths use it, where the toolbar is its `sm`-and-up height.
 *
 * @param theme The theme, for the navbar height and the page padding.
 * @returns The style rules.
 */
export function stickyPane(theme: Theme) {
	const navbar = (theme.mixins.toolbar[theme.breakpoints.up("sm")] as { minHeight: number }).minHeight;
	return { position: "sticky" as const, top: `calc(${navbar}px + ${theme.spacing(3)})`, height: `calc(100vh - ${navbar}px - ${theme.spacing(6)})`, overflowY: "auto" };
}
