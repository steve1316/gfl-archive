import { memo, useLayoutEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom";

import { Box, IconButton, Skeleton, Typography, alpha, styled } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { LoadError } from "archive-kit";
import type { StoryChapter, StoryChapterSummary } from "../../types/story";
import { storyBackgroundUrl } from "../../lib/assets";
import { pane, stickyPane } from "./styles";

/** The most placeholder rows drawn while a chapter loads. The longest chapter has 94 missions, which is far more than fits on screen. */
const SKELETON_ROWS = 8;

/** The tallest a chapter banner grows. Below it the banner shows the cover's whole 16:9 picture, and above it the picture is cropped around its centre. */
const BANNER_MAX_HEIGHT = 700;

/** The cover picture's height over its width. The covers are squares with a 16:9 picture between black bars. */
const ART_HEIGHT_RATIO = 9 / 16;

/** How far the missions fade out under the stuck chapter title on desktop, in pixels. */
const TITLE_FADE = 48;

/** The darkest the pinned cover gets as the missions scroll over it, as the opacity of a black layer. */
const ART_DARKEST = 0.6;

/** How far the missions scroll before the pinned cover reaches its darkest, in pixels. */
const ART_DARKEN_SCROLL = 300;

const styles = {
	// Desktop only. Black shows below the cover once the see-through missions run past it.
	pinnedPane: { bgcolor: "common.black" },
	art: {
		position: "relative",
		// The covers are squares with the 16:9 picture between black bars, so a 16:9 box at full width shows the picture and trims the bars.
		aspectRatio: `1 / ${ART_HEIGHT_RATIO}`,
		maxHeight: BANNER_MAX_HEIGHT,
		// Minus the art's own height, so the title and the missions start on top of it. Margin percentages follow the width, as the height does.
		mb: `max(-${ART_HEIGHT_RATIO * 100}%, -${BANNER_MAX_HEIGHT}px)`,
		borderBottom: 1,
		borderColor: "common.black",
		backgroundSize: "100% auto",
		backgroundPosition: "center",
		backgroundRepeat: "no-repeat",
		"&::before": {
			content: '""',
			position: "absolute",
			inset: 0,
			background: (theme: Theme) => `linear-gradient(180deg, transparent 45%, ${theme.palette.common.black} 100%)`
		}
	},
	// Darkens the cover as the missions scroll over it. The scroll handler sets its opacity, which the compositor animates alone.
	dim: { position: "absolute", inset: 0, bgcolor: "common.black", opacity: 0, willChange: "opacity" },
	// Desktop only. The cover stays put at the top and the chapter title sticks over it once it scrolls up there.
	pinned: { position: "sticky", top: 0 },
	head: { position: "relative", zIndex: 2, display: "flex", flexDirection: "column", px: 2.5, pt: 2.25, pb: 2 },
	missions: { position: "relative", zIndex: 1, bgcolor: "background.paper" },
	// Desktop only. See-through, so the cover shows behind the rows, with a hover that tints rather than hides it.
	pinnedMissions: { bgcolor: "transparent", "& > a:hover, & > a:focus-visible": { bgcolor: (theme: Theme) => alpha(theme.palette.common.white, 0.07) } },
	back: { position: "absolute", top: 8, left: 8, bgcolor: (theme: Theme) => alpha(theme.palette.background.paper, 0.7), "&:hover": { bgcolor: "background.paper" } },
	group: { color: "text.secondary" },
	label: { color: "secondary.main", fontSize: 26, fontWeight: 800, mr: 1.25 },
	name: { fontSize: 24, fontWeight: 700, textShadow: (theme: Theme) => `0 2px 10px ${theme.palette.common.black}` },
	count: { color: "text.secondary" },
	skeleton: { mx: 2.5, my: 1.375, height: 44 }
} satisfies Record<string, SxProps<Theme>>;

/**
 * One mission row. A single styled link with plain children, since the longest chapter lists 94 missions and a styled component per
 * cell made opening it block for ~80ms at 4x CPU throttle.
 */
const MissionLink = styled(RouterLink)(({ theme }) => ({
	display: "flex",
	gap: theme.spacing(1.75),
	padding: theme.spacing(1.375, 2.5),
	color: theme.palette.text.primary,
	textDecoration: "none",
	"& + &": { borderTop: `1px solid ${theme.palette.divider}` },
	"&:hover, &:focus-visible": { backgroundColor: theme.palette.raised },
	"& .number": { minWidth: 64, color: theme.palette.secondary.main, fontWeight: 700, fontVariantNumeric: "tabular-nums" },
	"& .title": { fontWeight: 600 },
	"& .description": { color: theme.palette.text.secondary, fontSize: 13 }
}));

/** Props for {@link ChapterPanel}. */
interface ChapterPanelProps {
	/** The chapter as the index lists it, which is enough for the banner before its missions arrive. */
	summary: StoryChapterSummary;
	/** The heading the chapter sits under in the list. */
	group: string;
	/** The chapter's missions, or null while they load. */
	chapter: StoryChapter | null;
	/** Whether the missions failed to load. */
	failed: boolean;
	/** Tries the load again. */
	onRetry: () => void;
	/** Whether the panel is pinned at the window's height, where its missions scroll inside it over the cover. The phone layout scrolls the page instead. */
	sticky: boolean;
	/** Where the back button over the banner's corner leads, as the phone layout's way back to the list. Left out, there is no button. */
	backTo?: string;
}

/**
 * Drops the chapter title onto the bottom of the cover, then on desktop runs the scroll effects. The title rides up and sticks at the top, the
 * missions fade out under it, and the cover darkens as they rise. Styles are written straight to the elements, so scrolling never re-renders.
 *
 * @param sticky Whether the pane scrolls inside itself, which is when the scroll effects run.
 * @returns Refs for the pane, the cover, its darkening layer, the spacer above the title, the title and the missions.
 */
function usePinnedScroll(sticky: boolean) {
	const paneRef = useRef<HTMLElement>(null);
	const artRef = useRef<HTMLDivElement>(null);
	const dimRef = useRef<HTMLDivElement>(null);
	const spacerRef = useRef<HTMLDivElement>(null);
	const headRef = useRef<HTMLDivElement>(null);
	const missionsRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const [pane, art, dim, spacer, head, missions] = [paneRef.current, artRef.current, dimRef.current, spacerRef.current, headRef.current, missionsRef.current];
		if (!pane || !art || !dim || !spacer || !head || !missions) {
			return;
		}
		// How far the pane scrolls before the title reaches its top and sticks.
		let rest = -1;
		let darkness = "";
		// Scroll events already arrive once a frame, so this runs straight from them and keeps pace with the scroll.
		const paint = () => {
			const scrolled = pane.scrollTop;
			const under = Math.max(0, scrolled - rest);
			// The fade grows in over the first scroll past the stick, so the first row is never faded at rest.
			missions.style.maskImage = under ? `linear-gradient(180deg, transparent ${under}px, black ${under + Math.min(TITLE_FADE, under)}px)` : "";
			const next = String(ART_DARKEST * Math.min(1, scrolled / ART_DARKEN_SCROLL));
			if (next !== darkness) {
				darkness = next;
				dim.style.opacity = next;
			}
		};
		const measure = () => {
			const next = Math.max(0, art.offsetHeight - head.offsetHeight);
			if (next !== rest) {
				rest = next;
				spacer.style.height = `${rest}px`;
			}
			if (sticky) {
				paint();
			}
		};
		// The cover's height follows the pane's width and a long name wraps the title, so both are watched.
		const observer = new ResizeObserver(measure);
		observer.observe(art);
		observer.observe(head);
		measure();
		if (sticky) {
			pane.addEventListener("scroll", paint, { passive: true });
		}
		return () => {
			observer.disconnect();
			pane.removeEventListener("scroll", paint);
		};
	}, [sticky]);

	return { paneRef, artRef, dimRef, spacerRef, headRef, missionsRef };
}

/**
 * One chapter: its cover with its label and name on the bottom, then its missions, each numbered and linking to the player.
 * On desktop the cover stays pinned and the missions scroll up over it, under the title once it sticks.
 *
 * @param props The chapter, its group, its missions and their load state, and an optional back link.
 * @returns The panel.
 */
function ChapterPanel({ summary, group, chapter, failed, onRetry, sticky, backTo }: ChapterPanelProps) {
	const count = `${summary.missions} ${summary.missions === 1 ? "mission" : "missions"}`;
	const { paneRef, artRef, dimRef, spacerRef, headRef, missionsRef } = usePinnedScroll(sticky);

	return (
		<Box ref={paneRef} component="section" aria-labelledby="story-chapter-title" sx={[pane, sticky && stickyPane, sticky && styles.pinnedPane]}>
			<Box ref={artRef} sx={[styles.art, sticky && styles.pinned]} style={{ backgroundImage: `url("${storyBackgroundUrl(summary.cover)}")` }}>
				<Box ref={dimRef} sx={styles.dim} />
				{backTo && (
					<IconButton component={RouterLink} to={backTo} aria-label="All chapters" sx={styles.back}>
						<ArrowBackIcon />
					</IconButton>
				)}
			</Box>
			<div ref={spacerRef} />
			<Box ref={headRef} sx={[styles.head, sticky && styles.pinned]}>
				<Typography component="span" variant="overline" sx={styles.group}>
					{group}
				</Typography>
				<Typography component="h1" id="story-chapter-title">
					<Box component="span" sx={styles.label}>
						{summary.label}
					</Box>
					<Box component="span" sx={styles.name}>
						{summary.name}
					</Box>
				</Typography>
				<Typography component="span" sx={styles.count}>
					{count}
				</Typography>
			</Box>
			<Box ref={missionsRef} sx={[styles.missions, sticky && styles.pinnedMissions]}>
				{failed ? (
					<LoadError what={summary.name} onRetry={onRetry} titleComponent="h2" />
				) : !chapter ? (
					Array.from({ length: Math.min(summary.missions, SKELETON_ROWS) }, (_, index) => <Skeleton key={index} variant="rounded" sx={styles.skeleton} />)
				) : (
					chapter.missions.map((mission) => (
						<MissionLink key={mission.id} to={`/story/${summary.id}/${encodeURIComponent(mission.scripts[0] ?? "")}`}>
							<span className="number">{mission.number}</span>
							<div>
								<div className="title">{mission.title}</div>
								<div className="description">{mission.description}</div>
							</div>
						</MissionLink>
					))
				)}
			</Box>
		</Box>
	);
}

export default memo(ChapterPanel);
