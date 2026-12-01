import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

// MaterialUI imports
import { Box, IconButton, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";

// MaterialUI icon imports
import CloseIcon from "@mui/icons-material/Close";

import { ArtPlaceholder, ArtZoomControls, FilterChip, LoadError, useCloseOnEscape, useZoomPan } from "archive-kit";
import { hocLive2dModelUrl } from "../../lib/assets";
import { hasHocLive2d } from "../../lib/processData";
import { useHocs } from "../../lib/useHocs";
import { motionTabs, useHocLive2dMotions } from "../../lib/useLive2dMotions";
import { useLive2dStage } from "../../lib/useLive2dStage";
import NotFound404 from "../../not_found_404";

const styles = {
	root: { position: "fixed", inset: 0, bgcolor: "common.black", zIndex: (theme: Theme) => theme.zIndex.modal, display: "flex", flexDirection: "column" },
	header: { display: "flex", alignItems: "center", gap: 1, p: 1, color: "common.white" },
	iconButton: { color: "inherit" },
	title: { flexGrow: 1 },
	centred: { flexGrow: 1, display: "grid", placeItems: "center", p: 2 },
	placeholderStage: { position: "absolute", inset: 0, display: "grid", placeItems: "center", p: 2 },
	placeholderBox: { width: 256, maxWidth: "60vw" },
	placeholder: { aspectRatio: "1 / 1" },
	stage: { flexGrow: 1, position: "relative", overflow: "hidden", cursor: "pointer" },
	canvas: { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" },
	statusOverlay: { position: "absolute", inset: 0, display: "grid", placeItems: "center", p: 2 },
	footer: { display: "flex", justifyContent: "center", p: 1 },
	tiles: { display: "flex", flexWrap: "wrap", justifyContent: "center", listStyle: "none", p: 0, m: 0, gap: 0.5 }
} satisfies Record<string, SxProps<Theme>>;

/**
 * Full-screen Live2D viewer for a HOC's model, with zoom, pan and motion cycling.
 *
 * A route rather than an overlay, like the T-Doll and fairy Live2D viewers, so Back closes it and the model can be linked to.
 *
 * @returns The viewer, a retry notice, or the 404 page for an unknown id.
 */
export default function HocLive2d() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const location = useLocation();
	const { data, loadFailed, retry } = useHocs();

	// Captured at open, so a pasted link's `default` key is read before anything else changes the location.
	const openedKey = useRef(location.key);

	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const zoom = useZoomPan<HTMLDivElement>({ minScale: 1, maxScale: 6, doubleScale: 2.5, doubleClickZoom: false });

	const hoc = data?.items.find((entry) => String(entry.id) === id);
	const hosted = hoc !== undefined && hasHocLive2d(hoc.id);
	const modelUrl = hosted ? hocLive2dModelUrl(hoc.id) : undefined;

	const motions = useHocLive2dMotions(hosted ? hoc.id : undefined);
	const tabs = useMemo(() => motionTabs(motions ?? []), [motions]);

	const live2dStage = useLive2dStage(canvasRef, modelUrl, tabs, zoom.containerRef);

	// Opened from the HOC page, going back returns to it. Opened from a pasted link there is nothing to go back to, so the HOC page opens instead.
	const close = useCallback(() => {
		if (openedKey.current !== "default") {
			void navigate(-1);
			return;
		}
		void navigate(`/hoc/${id ?? ""}`, { replace: true });
	}, [navigate, id]);

	useCloseOnEscape(close);

	useEffect(() => {
		if (hoc) {
			document.title = `${hoc.name} Live2D`;
		}
	}, [hoc]);

	const handleTileToggle = useCallback((value?: string | number) => live2dStage.playMotion(String(value)), [live2dStage.playMotion]);

	// A click anywhere on the stage advances to the next motion in the tile order, same as the HOC card.
	const handleStageClick = useCallback(() => {
		if (zoom.wasDragged()) {
			return;
		}
		live2dStage.advance();
	}, [zoom.wasDragged, live2dStage.advance]);

	if (data !== null && hoc === undefined) {
		return <NotFound404 message={`There is no HOC with the id ${id ?? ""}.`} />;
	}

	return (
		<Box sx={styles.root}>
			<Box sx={styles.header}>
				<IconButton onClick={close} aria-label="close" sx={styles.iconButton}>
					<CloseIcon />
				</IconButton>
				<Typography variant="h6" noWrap sx={styles.title}>
					{hoc?.name ?? (loadFailed ? "" : "Loading...")}
				</Typography>
				{hosted ? <ArtZoomControls zoom={zoom} /> : null}
			</Box>

			{loadFailed ? (
				<Box sx={styles.centred}>
					<LoadError what="this HOC" onRetry={retry} titleComponent="h1" />
				</Box>
			) : (
				// Always mounted, since the zoom hook attaches its wheel and resize listeners to this box once, on mount.
				<Box ref={zoom.containerRef} sx={styles.stage} style={zoom.containerStyle} {...zoom.handlers} onClick={handleStageClick}>
					{hoc === undefined ? null : hosted ? (
						<>
							<Box key={modelUrl} component="canvas" ref={canvasRef} sx={styles.canvas} style={zoom.contentStyle} />
							{live2dStage.status === "error" ? (
								<Box sx={styles.statusOverlay}>
									<LoadError what="this HOC's Live2D model" onRetry={live2dStage.retry} />
								</Box>
							) : live2dStage.status === "loading" ? (
								<Box sx={styles.statusOverlay}>
									<Typography variant="body2" color="common.white" sx={{ opacity: 0.7 }}>
										Loading...
									</Typography>
								</Box>
							) : null}
						</>
					) : (
						<Box sx={styles.placeholderStage}>
							<Box sx={styles.placeholderBox}>
								<ArtPlaceholder name={hoc.name} sx={styles.placeholder} />
							</Box>
						</Box>
					)}
				</Box>
			)}

			{hosted ? (
				<Box sx={styles.footer}>
					<Box component="ul" sx={styles.tiles} aria-label="Motions">
						{tabs.map((tab) => (
							<li key={tab.value}>
								<FilterChip label={tab.label} selected={tab.value === live2dStage.motion} value={tab.value} onToggle={handleTileToggle} />
							</li>
						))}
					</Box>
				</Box>
			) : null}
		</Box>
	);
}
