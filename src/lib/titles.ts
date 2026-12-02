/**
 * Tab titles for the character pages. The kit adds the site name after them, so these build only the page's own part.
 */

import type { RawForm } from "../types/tdoll";

/** The fields of a T-Doll form its tab title reads. */
type TitledForm = Pick<RawForm, "name" | "rarity" | "type">;

/**
 * A T-Doll's tab title, with the rarity and type of the form on screen. Rarity 1 is the collaboration "Extra" rarity, so it reads as a word.
 *
 * @param doll The doll, with its normal form and its Mod form or null.
 * @param doll.normal The base form.
 * @param doll.mod The Mod form, or null when the doll has none.
 * @param isMod True when the page shows the Mod form. A doll with no Mod falls back to its normal form.
 * @returns The title, such as `SAA (4* HG)` or `Raiden Mei (Extra RF)`.
 */
export function dollTitle(doll: { normal: TitledForm; mod: TitledForm | null }, isMod: boolean): string {
	const form = isMod && doll.mod ? doll.mod : doll.normal;
	return `${form.name} (${form.rarity === 1 ? "Extra" : `${form.rarity}*`} ${form.type})`;
}

/**
 * An enemy's tab title, with its faction, and "Boss" for the named bosses.
 *
 * @param enemy The enemy.
 * @param enemy.name The enemy's name.
 * @param enemy.faction The enemy's faction, such as `Sangvis Ferri`.
 * @param enemy.boss Whether the enemy is a boss.
 * @returns The title, such as `Intruder (Sangvis Ferri Boss)`.
 */
export function enemyTitle(enemy: { name: string; faction: string; boss: boolean }): string {
	return `${enemy.name} (${enemy.faction}${enemy.boss ? " Boss" : ""})`;
}

/**
 * A HOC's tab title, with its class.
 *
 * @param hoc The HOC.
 * @param hoc.name The HOC's name.
 * @param hoc.className The HOC's class, such as `Anti-Tank Weapon`.
 * @returns The title, such as `BGM-71 (Anti-Tank Weapon)`.
 */
export function hocTitle(hoc: { name: string; className: string }): string {
	return `${hoc.name} (${hoc.className})`;
}

/**
 * A fairy's tab title, with its type.
 *
 * @param fairy The fairy.
 * @param fairy.name The fairy's name.
 * @param fairy.typeName The fairy's type, such as `Reinforce`.
 * @returns The title, such as `Parachute Fairy (Reinforce)`.
 */
export function fairyTitle(fairy: { name: string; typeName: string }): string {
	return `${fairy.name} (${fairy.typeName})`;
}
