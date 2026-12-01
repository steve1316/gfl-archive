import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// MaterialUI imports
import { Box, CardMedia, Chip, Container, Fab, Grid, Paper, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";

// MaterialUI icon imports
import ZoomOutMapIcon from "@mui/icons-material/ZoomOutMap";

// Component imports
import { ANIMATIONS_COLUMN_WIDTH, ArtPlaceholder, FAB_EXPAND_SX, HOC_CARD_ASPECT, LoadError, ScrollToTop, useDocumentTitle } from "archive-kit";
import NotFound404 from "../../not_found_404";
import HocAnimationsPanel from "./HocAnimationsPanel";
import HocSkillsPanel from "./HocSkillsPanel";
import HocStatsPanel from "./HocStatsPanel";

import { hocCardUrl, hocFullArtUrl } from "../../lib/assets";
import { formatBuildTime } from "../../lib/buildTime";
import { loadHocSpineRigs } from "../../lib/data";
import { hasHocArt } from "../../lib/processData";
import { useHocs } from "../../lib/useHocs";
import type { HocSpineEntry } from "../../types/spine";

const styles = {
	page: { pt: 2, pb: 3, maxWidth: 1800, mx: "auto" },
	section: { p: { xs: 2, md: 2.5 }, height: "100%" },
	sectionHeading: { mb: 1.5 },
	// The doll page's first row: the hero grows beside the shared Animations column, but never below 55% of the row.
	heroBesideAnimations: { minWidth: { md: "55%" } },
	animationsColumn: { width: { md: ANIMATIONS_COLUMN_WIDTH.md, lg: ANIMATIONS_COLUMN_WIDTH.lg } },
	hero: { display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: { xs: 2, md: 3 } },
	// Holds the full art and its expand button, which sits in the art's bottom-right corner.
	fullArtBox: { position: "relative", mb: 2 },
	fullArt: { width: "100%", aspectRatio: "2 / 1", objectFit: "cover", borderRadius: "8px", display: "block" },
	art: { width: { xs: 160, sm: 220 }, aspectRatio: HOC_CARD_ASPECT, flex: "none", borderRadius: "8px", overflow: "hidden" },
	name: { fontWeight: 700 },
	facts: { display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }
} satisfies Record<string, SxProps<Theme>>;

/**
 * One HOC's page: its crew description, stats at any level and star rank, facts, skills and animations.
 *
 * @returns The HOC page, a loading state, a retry notice, or the 404 page for an unknown id.
 */
export default function HOCPage() {
	const { id: rawId } = useParams<{ id: string }>();
	const { data, loadFailed, retry } = useHocs();
	// Tagged with the HOC it belongs to, so moving to another HOC never renders the previous one's rigs against the new id. The entry is null
	// when the HOC has no rigs or the index could not load.
	const [spineRigs, setSpineRigs] = useState<{ hocId: number; entry: HocSpineEntry | null } | undefined>();

	const hoc = data?.items.find((entry) => String(entry.id) === rawId);
	const hasFullArt = hoc !== undefined && hasHocArt(hoc.id, "full");
	// The full scene already shows the HOC, so the hero only gets the card, or a placeholder, when there is no full art.
	const heroArt =
		hoc === undefined || hasFullArt ? null : hasHocArt(hoc.id, "card") ? (
			<CardMedia component="img" image={hocCardUrl(hoc.id)} alt="" sx={styles.art} />
		) : (
			<ArtPlaceholder name={hoc.name} sx={styles.art} />
		);
	const hocId = hoc?.id;
	const spineEntry = spineRigs !== undefined && spineRigs.hocId === hocId ? spineRigs.entry : undefined;
	// Kept while the index loads, so the banner does not draw full width and then shrink.
	const showAnimations = spineEntry !== null;

	useDocumentTitle(hoc?.name);
	useEffect(() => {
		if (hoc) {
			document.querySelector('meta[name="description"]')?.setAttribute("content", `${hoc.name}, a ${hoc.className} Heavy Ordnance Corps unit`);
		}
	}, [hoc]);

	// The rig index is fetched on its own, so a HOC page renders without waiting on it. A failed fetch just leaves the section out.
	useEffect(() => {
		if (hocId === undefined) {
			return;
		}
		let active = true;
		loadHocSpineRigs(hocId)
			.catch(() => undefined)
			.then((entry) => active && setSpineRigs({ hocId, entry: entry ?? null }));
		return () => {
			active = false;
		};
	}, [hocId]);

	if (loadFailed) {
		return (
			<Container component="main" sx={styles.page}>
				<LoadError what="this HOC" onRetry={retry} titleComponent="h1" />
			</Container>
		);
	}
	if (data === null) {
		return <Box component="main" />;
	}
	if (hoc === undefined) {
		return <NotFound404 message={`There is no HOC with the id ${rawId ?? ""}.`} />;
	}

	return (
		<main>
			<ScrollToTop />
			<Container sx={styles.page} maxWidth={false}>
				<Grid container spacing={2}>
					{/* Art, name, class and the crew description, with the Animations card beside it from md up */}
					<Grid size={showAnimations ? { xs: 12, md: "grow" } : 12} sx={showAnimations ? styles.heroBesideAnimations : undefined}>
						<Paper sx={styles.section} variant="outlined">
							{hasFullArt ? (
								<Box sx={styles.fullArtBox}>
									<CardMedia component="img" image={hocFullArtUrl(hoc.id)} alt={`${hoc.name} artwork`} sx={styles.fullArt} />
									<Fab color="primary" component={Link} to={`/hoc/${hoc.id}/art`} sx={FAB_EXPAND_SX} aria-label="view full art">
										<ZoomOutMapIcon />
									</Fab>
								</Box>
							) : null}
							<Box sx={styles.hero}>
								{heroArt}
								<Box sx={styles.facts}>
									<Typography component="h1" variant="h4" sx={styles.name}>
										{hoc.name}
									</Typography>
									<Typography variant="body2" color="text.secondary">
										HOC #{hoc.id} · Released {hoc.released} · Support range {hoc.range} node{hoc.range === 1 ? "" : "s"} · Production {formatBuildTime(hoc.productionSeconds)}
									</Typography>
									<Box>
										<Chip label={hoc.className} color="primary" variant="outlined" size="small" />
									</Box>
									<Typography variant="body1" color="text.secondary">
										{hoc.description}
									</Typography>
								</Box>
							</Box>
						</Paper>
					</Grid>

					{showAnimations ? (
						<Grid size={{ xs: 12, md: "auto" }} sx={styles.animationsColumn}>
							<HocAnimationsPanel key={hoc.id} hocId={hoc.id} entry={spineEntry} />
						</Grid>
					) : null}

					<Grid size={{ xs: 12, md: 6 }}>
						<Paper sx={styles.section} variant="outlined">
							<Typography variant="h6" component="h2" sx={styles.sectionHeading}>
								Stats
							</Typography>
							{/* Keyed by HOC so moving to another HOC starts again at the highest level and rank. */}
							<HocStatsPanel key={hoc.id} hoc={hoc} allHocs={data.items} constants={data.constants} />
						</Paper>
					</Grid>

					<Grid size={{ xs: 12, md: 6 }}>
						<Paper sx={styles.section} variant="outlined">
							<Typography variant="h6" component="h2" sx={styles.sectionHeading}>
								Skills
							</Typography>
							<HocSkillsPanel key={hoc.id} skills={hoc.skills} />
						</Paper>
					</Grid>
				</Grid>
			</Container>
		</main>
	);
}
