/** Display settings shared by the Host schema and the browser store. */

export const DEFAULT_CONFIG = Object.freeze({
	colorScheme: "green",
	defaultView: "year",
	language: "auto",
	showOnHome: true,
	showInLeftSidebar: true,
	showInRightSidebar: true
});

export const COLOR_SCHEMES = Object.freeze(["green", "blue", "orange", "red", "purple", "teal"]);
export const VIEW_MODES = Object.freeze(["year", "month"]);
export const LANGUAGE_MODES = Object.freeze(["auto", "zh", "en"]);

const VISIBILITY_FIELDS = ["showOnHome", "showInLeftSidebar", "showInRightSidebar"];

function isPlainObject(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Coerce an untrusted document to the canonical settings shape. */
export function parseConfig(raw) {
	const config = { ...DEFAULT_CONFIG };
	if (!isPlainObject(raw)) return config;
	if (typeof raw.colorScheme === "string") {
		const scheme = raw.colorScheme.trim();
		if (scheme.length > 0 && scheme.length <= 32) config.colorScheme = scheme;
	}
	if (typeof raw.defaultView === "string" && VIEW_MODES.includes(raw.defaultView.trim())) {
		config.defaultView = raw.defaultView.trim();
	}
	if (typeof raw.language === "string" && LANGUAGE_MODES.includes(raw.language.trim())) {
		config.language = raw.language.trim();
	}
	for (const field of VISIBILITY_FIELDS) {
		if (typeof raw[field] === "boolean") config[field] = raw[field];
	}
	return config;
}
