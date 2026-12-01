import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

// MaterialUI imports
import { Box, IconButton, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";

// MaterialUI icon imports
import CloseIcon from "@mui/icons-material/Close";

import { ArtPlaceholder, ArtZoomControls, containArtSx, LoadError, useArtPanBounds, useCloseOnEscape, useZoomPan } from "archive-kit";
import { hocFullArtUrl } from "../../lib/assets";
import { hasHocArt } from "../../lib/processData";
import { useHocs } from "../../lib/useHocs";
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
	stage: { flexGrow: 1, position: "relative", overflow: "hidden" }
} satisfies Record<string, SxProps<Theme>>;

/**
 * Full-screen viewer for a HOC's full art, with zoom and pan.
 *
 * A route rather than an overlay, like the T-Doll and fairy art viewers, so Back closes it and the art can be linked to.
 *
 * @returns The viewer, a retry notice, or the 404 page for an unknown id.
 */
export default function HocArt() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const location = useLocation();
	const { data, loadFailed, retry } = useHocs();

	// Captured at open, so a pasted link's `default` key is read before anything else changes the location.
	const openedKey = useRef(location.key);

	// The art element fills the stage, so its box is the stage's size and its natural size gives the drawn picture's shape.
	const artRef = useRef<HTMLImageElement | null>(null);

	const panBounds = useArtPanBounds(artRef);

	const zoom = useZoomPan<HTMLDivElement>({ minScale: 1, maxScale: 6, doubleScale: 2.5, panBounds });

	const hoc = data?.items.find((entry) => String(entry.id) === id);
	const hosted = hoc !== undefined && hasHocArt(hoc.id, "full");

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
			document.title = `${hoc.name} art`;
		}
	}, [hoc]);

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
					<LoadError what="this HOC's art" onRetry={retry} titleComponent="h1" />
				</Box>
			) : (
				// Always mounted, since the zoom hook attaches its wheel and resize listeners to this box once, on mount.
				<Box ref={zoom.containerRef} sx={styles.stage} style={zoom.containerStyle} {...zoom.handlers}>
					{hoc === undefined ? null : hosted ? (
						// Not draggable: a mouse drag on an image otherwise starts the browser's own image drag, which cancels the pan.
						<Box component="img" ref={artRef} src={hocFullArtUrl(hoc.id)} alt="" draggable={false} sx={containArtSx} style={zoom.contentStyle} />
					) : (
						<Box sx={styles.placeholderStage}>
							<Box sx={styles.placeholderBox}>
								<ArtPlaceholder name={hoc.name} sx={styles.placeholder} />
							</Box>
						</Box>
					)}
				</Box>
			)}
		</Box>
	);
}
