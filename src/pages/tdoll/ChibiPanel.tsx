import { memo, useMemo, useState } from "react";
import { Link } from "react-router-dom";

// MaterialUI imports
import { Box, Fab } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";

// MaterialUI icon imports
import ZoomOutMapIcon from "@mui/icons-material/ZoomOutMap";

import Live2dStage from "../../components/Live2dStage";
import SpineStage from "../../components/SpineStage";
import { ANIMATION_STAGE_SX, AnimationsCard, AnimationsToggleRow, FAB_EXPAND_SX, QuoteLine } from "archive-kit";
import type { AnimationsCardRow } from "archive-kit";
import { skinLive2dModelUrl, spineImageBase, spineUrl } from "../../lib/assets";
import { resolveSkinLive2dVariant, useSkinLive2dMotions } from "../../lib/useLive2dMotions";
import type { SpineRig } from "../../types/spine";

/** Which animation source is on screen: the battle rig, the dorm rig, or the skin's Live2D model. */
export type ChibiMode = "battle" | "dorm" | "live2d";

const styles = {
	// The Live2D Normal/Damaged row and dialogue line sit under the caption, so they keep a gap above.
	below: { mt: 1 },
	dialogueLine: { mt: 1, color: "text.secondary" }
} satisfies Record<string, SxProps<Theme>>;

/** Props for ChibiPanel. */
interface ChibiPanelProps {
	/** Which animation source is on screen: the battle rig, the dorm rig, or the skin's Live2D model. */
	mode: ChibiMode;
	/** Called with the tapped toggle's value when the reader switches between Battle, Dorm and Live2D. */
	onSelectMode: (mode: ChibiMode) => void;
	/** The Spine rig to play, or undefined when this doll has no published Spine data. */
	spineRig: SpineRig | undefined;
	/** The doll's base id, used to build the Spine and Live2D asset URLs. */
	normalId: number;
	/** `mod` when the Mod form is on screen, else `base`. Selects which Live2D model to load. */
	live2dForm: string;
	/** `base` for the form's own art, or the skin id as a string. Selects which Live2D model to load. */
	live2dSkinKey: string;
	/** The variants this exact form/skin actually has, such as `["normal"]` or `["normal", "damaged"]`. Empty when it has none. */
	live2dVariants: string[];
	/** Whether the current form/skin combination has a published Live2D model, so the Live2D toggle option can be offered. */
	hasLive2d: boolean;
	/** Placement of the card in the page's row, such as the top offset that lines it up with the portrait. */
	sx?: SxProps<Theme>;
}

/**
 * The doll's Animations card: a Battle/Dorm/Live2D row, then archive-kit's animation stage, where a tap steps to the next animation or motion
 * and the caption names it. In Live2D mode, a Normal/Damaged row and the playing motion's dialogue line follow. The stage mounts once scrolled near.
 *
 * @param props Component props.
 * @returns The card.
 */
export default memo(function ChibiPanel({ mode, onSelectMode, spineRig, normalId, live2dForm, live2dSkinKey, live2dVariants, hasLive2d, sx }: ChibiPanelProps) {
	// The reader's raw Normal/Damaged pick, independent of the page's own damaged-art toggle, since a reader previewing a Live2D pose
	// is not necessarily asking to also flip the portrait and hero art. Null until they pick, so the default below applies.
	const [variantPreference, setVariantPreference] = useState<string | null>(null);
	// The motion group the stage is playing, for its dialogue line.
	const [motion, setMotion] = useState<string | null>(null);

	// Derived in render from the variants this exact form/skin actually has, so the first render after a skin change already names a model
	// that exists for the new skin.
	const variant = resolveSkinLive2dVariant(live2dVariants, variantPreference);
	const hasBothVariants = live2dVariants.length > 1;

	// Gated on the mode being "live2d", since each doll's motions are their own network request.
	const motionId = mode === "live2d" ? normalId : undefined;
	const normalMotions = useSkinLive2dMotions(motionId, live2dForm, live2dSkinKey, "normal");
	const damagedMotions = useSkinLive2dMotions(motionId, live2dForm, live2dSkinKey, "damaged");
	const motions = variant === "damaged" ? damagedMotions : normalMotions;
	const live2dModelUrl = skinLive2dModelUrl(normalId, live2dForm, live2dSkinKey, variant);

	// Read with ?? rather than a strict null check, since fairy and HOC motions omit `line` entirely, not just null it.
	const dialogueLine = motions?.find((entry) => entry.model3Group === motion)?.line ?? null;
	// Each distinct quote this model has, so the card keeps one height as motions with and without a quote take turns.
	const quotes = useMemo(() => [...new Set((motions ?? []).flatMap((entry) => (entry.line ? [entry.line] : [])))], [motions]);

	// Opens the full-page viewer on the exact combination this card is showing right now.
	const live2dViewerLink = `/tdoll/${normalId}/live2d?form=${live2dForm}&skin=${live2dSkinKey}&variant=${variant}`;
	const live2dOverlay = useMemo(
		() => (
			<Fab color="primary" component={Link} to={live2dViewerLink} sx={FAB_EXPAND_SX} aria-label="view full-page Live2D model">
				<ZoomOutMapIcon />
			</Fab>
		),
		[live2dViewerLink]
	);

	const modeRow: AnimationsCardRow<ChibiMode> = {
		ariaLabel: "Animation mode",
		value: mode,
		options: [{ value: "battle", label: "Battle" }, { value: "dorm", label: "Dorm" }, ...(hasLive2d ? [{ value: "live2d" as const, label: "Live2D" }] : [])],
		onChange: onSelectMode
	};

	let stage = null;
	if (mode === "live2d") {
		stage = <Live2dStage modelUrl={live2dModelUrl} motions={motions} label="T-Doll Live2D model" onMotionChange={setMotion} overlay={live2dOverlay} resetCorner="left" sx={ANIMATION_STAGE_SX} />;
	} else if (spineRig) {
		stage = (
			<SpineStage
				skelUrl={spineUrl(normalId, spineRig.skel, "skel")}
				atlasUrl={spineUrl(normalId, spineRig.atlas, "atlas")}
				imageBase={spineImageBase(normalId, spineRig.atlas)}
				anims={spineRig.anims}
				label="T-Doll chibi animation"
				sx={ANIMATION_STAGE_SX}
			/>
		);
	}

	const showVariants = mode === "live2d" && hasBothVariants;
	const showLine = mode === "live2d" && quotes.length > 0;
	const below =
		showVariants || showLine ? (
			<Box sx={styles.below}>
				{showVariants ? (
					<AnimationsToggleRow<string>
						ariaLabel="Live2D variant"
						value={variant}
						options={[
							{ value: "normal", label: "Normal" },
							{ value: "damaged", label: "Damaged" }
						]}
						onChange={setVariantPreference}
					/>
				) : null}
				{showLine ? <QuoteLine lines={quotes} active={dialogueLine} sx={styles.dialogueLine} /> : null}
			</Box>
		) : null;

	return <AnimationsCard lazy rows={[modeRow]} stage={stage} below={below} sx={sx} />;
});
