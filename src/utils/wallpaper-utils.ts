import { setHue } from "@utils/setting-utils";
import { siteConfig } from "@/config";
import type { WallpaperMode } from "@/types/config";

const MODE_KEY = "wallpaper-mode";
const CUSTOM_KEY = "wallpaper-custom";
const BACKGROUND_ID = "page-background";

/** 上传图片压缩后的最长边（px） */
const MAX_EDGE = 1920;
/** JPEG 压缩质量 */
const JPEG_QUALITY = 0.82;
/** localStorage 单条数据的安全上限（字符数），超过则拒绝保存 */
const MAX_DATA_URL_LENGTH = 4_500_000;

export const WALLPAPER_MODES: WallpaperMode[] = [
	"anime",
	"bing",
	"solid",
	"custom",
	"none",
];

/** 每次应用壁纸自增，用于丢弃过期的异步加载结果 */
let applyToken = 0;

/** 当前真正显示在页面上的壁纸地址（用于「保存壁纸」） */
let currentWallpaperSrc: string | null = null;

/** 当前壁纸的原始字节；有它才能「保存同一张」并支持动态取色 */
let currentWallpaperBlob: Blob | null = null;

export function getCurrentWallpaperSrc(): string | null {
	return currentWallpaperSrc;
}

export function isWallpaperMode(value: unknown): value is WallpaperMode {
	return (
		typeof value === "string" && (WALLPAPER_MODES as string[]).includes(value)
	);
}

export function getWallpaperMode(): WallpaperMode {
	if (typeof localStorage === "undefined") {
		return siteConfig.apibanner.defaultMode;
	}
	const stored = localStorage.getItem(MODE_KEY);
	return isWallpaperMode(stored) ? stored : siteConfig.apibanner.defaultMode;
}

export function setWallpaperMode(mode: WallpaperMode): void {
	localStorage.setItem(MODE_KEY, mode);
}

/** 自定义壁纸的图片地址（http(s) 链接或压缩后的 data URL） */
export function getCustomWallpaper(): string {
	if (typeof localStorage === "undefined") {
		return "";
	}
	return localStorage.getItem(CUSTOM_KEY) || "";
}

export function setCustomWallpaper(src: string): void {
	if (src) {
		localStorage.setItem(CUSTOM_KEY, src);
	} else {
		localStorage.removeItem(CUSTOM_KEY);
	}
}

function withCacheBuster(url: string): string {
	if (/^(data:|blob:)/i.test(url)) {
		return url;
	}
	return `${url}${url.includes("?") ? "&" : "?"}_r=${Date.now()}`;
}

function applyCoverStyle(bg: HTMLElement): void {
	bg.style.backgroundSize = "cover";
	bg.style.backgroundPosition = "center";
	bg.style.backgroundRepeat = "no-repeat";
	// 注意：不要设置 background-attachment: fixed。
	// 这个元素本身已经是 position: fixed，再加 fixed attachment 会让 Chromium
	// 在 backdrop-filter 模糊层边缘产生一条发亮的渲染接缝。
}

/**
 * 依次尝试候选地址，第一个能用的就应用上去。
 *
 * 优先走 fetch → Blob → objectURL：
 *  - 这样「保存壁纸」下载的就是当前这一张，而不是再次请求接口拿到的新随机图；
 *  - 也让 canvas 可以读取像素，从而支持「动态取色」。
 * 拿不到 Blob（接口没开 CORS）时，退回到 <img> 预加载，此时无法精确保存。
 */
async function loadFirstAvailable(
	bg: HTMLElement,
	sources: string[],
	fallback: string,
	token: number,
): Promise<void> {
	for (const src of sources) {
		if (token !== applyToken) {
			return;
		}

		const blob = await fetchAsImageBlob(src);
		if (blob) {
			const objectUrl = URL.createObjectURL(blob);
			try {
				await loadImage(objectUrl);
			} catch {
				URL.revokeObjectURL(objectUrl);
				continue;
			}
			if (token !== applyToken) {
				URL.revokeObjectURL(objectUrl);
				return;
			}
			bg.style.backgroundImage = `url("${objectUrl}")`;
			currentWallpaperSrc = objectUrl;
			currentWallpaperBlob = blob;
			void applyDynamicHue(blob);
			return;
		}

		// CORS 受限：退回普通预加载，能显示但不能精确保存 / 取色
		const ok = await preload(src);
		if (!ok) {
			continue;
		}
		if (token !== applyToken) {
			return;
		}
		bg.style.backgroundImage = `url("${src}")`;
		currentWallpaperSrc = src;
		currentWallpaperBlob = null;
		return;
	}

	// 全部失败 → 本地兜底图（同源，通常会走 Blob 分支）
	const fallbackBlob = await fetchAsImageBlob(fallback);
	if (token !== applyToken) {
		return;
	}
	if (fallbackBlob) {
		const objectUrl = URL.createObjectURL(fallbackBlob);
		bg.style.backgroundImage = `url("${objectUrl}")`;
		currentWallpaperSrc = objectUrl;
		currentWallpaperBlob = fallbackBlob;
		void applyDynamicHue(fallbackBlob);
		return;
	}
	bg.style.backgroundImage = `url("${fallback}")`;
	currentWallpaperSrc = fallback;
	currentWallpaperBlob = null;
}

function preload(src: string): Promise<boolean> {
	return new Promise((resolve) => {
		const img = new Image();
		img.onload = () => resolve(true);
		img.onerror = () => resolve(false);
		img.src = src;
	});
}

async function fetchAsImageBlob(src: string): Promise<Blob | null> {
	try {
		const response = await fetch(src, { mode: "cors", credentials: "omit" });
		if (!response.ok) {
			return null;
		}
		const blob = await response.blob();
		return blob.type.startsWith("image/") ? blob : null;
	} catch {
		return null;
	}
}

/**
 * 把当前模式应用到 `#page-background`。
 * 纯色 / 无壁纸只改 `data-wallpaper`，底色由 global.css 里跟随明暗的 CSS 变量负责，
 * 这样明暗切换时不需要重新计算。
 */
export function applyWallpaper(options?: { randomize?: boolean }): void {
	if (typeof document === "undefined") {
		return;
	}

	const mode = getWallpaperMode();
	const bg = document.getElementById(BACKGROUND_ID);
	const token = ++applyToken;

	document.documentElement.dataset.wallpaper = mode;

	if (!bg) {
		return;
	}

	const { enable, defaultSrc, animeApiList, bingApiList } =
		siteConfig.apibanner;
	const randomize = options?.randomize ?? false;
	const bust = (list: string[]): string[] =>
		randomize ? list.map(withCacheBuster) : list;

	// 每次切换先清空上一次的图片，避免旧壁纸残留
	bg.style.backgroundImage = "none";
	bg.style.backgroundColor = "transparent";
	currentWallpaperSrc = null;
	currentWallpaperBlob = null;

	if (mode === "solid" || mode === "none") {
		return;
	}

	applyCoverStyle(bg);

	// apibanner.enable 关掉时，两种 API 模式都直接回退本地图
	if (mode === "anime") {
		loadFirstAvailable(bg, enable ? bust(animeApiList) : [], defaultSrc, token);
		return;
	}

	if (mode === "bing") {
		loadFirstAvailable(bg, enable ? bust(bingApiList) : [], defaultSrc, token);
		return;
	}

	// custom：没设置过就用默认图兜底
	const custom = getCustomWallpaper();
	loadFirstAvailable(bg, [custom || defaultSrc], defaultSrc, token);
}

/** API 模式下换一张（纯色 / 无壁纸 / 自定义链接无意义） */
export function randomizeWallpaper(): void {
	applyWallpaper({ randomize: true });
}

export type WallpaperSaveResult = "downloaded" | "opened";

function guessExtension(src: string): string {
	if (src.startsWith("data:image/")) {
		const match = /^data:image\/([a-z0-9+.-]+)/i.exec(src);
		if (match) {
			return match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
		}
	}
	const clean = src.split("?")[0].split("#")[0];
	const ext = clean.slice(clean.lastIndexOf(".") + 1).toLowerCase();
	return ["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)
		? ext === "jpeg"
			? "jpg"
			: ext
		: "jpg";
}

function triggerDownload(href: string, filename: string): void {
	const link = document.createElement("a");
	link.href = href;
	link.download = filename;
	link.rel = "noopener";
	link.style.display = "none";
	document.body.appendChild(link);
	link.click();
	link.remove();
}

function extensionFor(blob: Blob | null, src: string): string {
	if (blob) {
		const sub = blob.type.split("/")[1];
		if (sub) {
			return sub === "jpeg" ? "jpg" : sub;
		}
	}
	return guessExtension(src);
}

/**
 * 保存当前显示的壁纸。
 * 加载时已经抓到了 Blob，所以保存下来的就是页面上这一张。
 * 只有在 Blob 缺失（接口不允许跨域读取）时才退回重新请求，再不行就新标签页打开。
 */
export async function saveCurrentWallpaper(): Promise<WallpaperSaveResult> {
	const src = currentWallpaperSrc;
	if (!src) {
		throw new Error("WALLPAPER_ERROR_NONE");
	}

	const stamp = new Date().toISOString().slice(0, 10);
	const filename = `wallpaper-${stamp}.${extensionFor(currentWallpaperBlob, src)}`;

	if (currentWallpaperBlob) {
		const objectUrl = URL.createObjectURL(currentWallpaperBlob);
		triggerDownload(objectUrl, filename);
		setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
		return "downloaded";
	}

	if (src.startsWith("data:")) {
		triggerDownload(src, filename);
		return "downloaded";
	}

	try {
		const response = await fetch(src, { mode: "cors", credentials: "omit" });
		if (!response.ok) {
			throw new Error(`HTTP ${response.status}`);
		}
		const blob = await response.blob();
		const objectUrl = URL.createObjectURL(blob);
		triggerDownload(objectUrl, filename);
		setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
		return "downloaded";
	} catch {
		window.open(src, "_blank", "noopener,noreferrer");
		return "opened";
	}
}

/* ------------------------------------------------------------------
 * 动态配色（近似 Material You）：
 * 从壁纸里取一个主色相，替换全站的 --hue。
 * 因为主题体系的彩度/明度是固定的，这里只需要给出 hue。
 * ------------------------------------------------------------------ */

export type ThemeColorMode = "auto" | "manual";
export const THEME_HUE_EVENT = "wallpaper:hue";

const COLOR_MODE_KEY = "theme-color-mode";

export function getThemeColorMode(): ThemeColorMode {
	if (typeof localStorage === "undefined") {
		return "auto";
	}
	return localStorage.getItem(COLOR_MODE_KEY) === "manual" ? "manual" : "auto";
}

export function setThemeColorMode(mode: ThemeColorMode): void {
	localStorage.setItem(COLOR_MODE_KEY, mode);
}

async function extractHue(blob: Blob): Promise<number | null> {
	const objectUrl = URL.createObjectURL(blob);
	try {
		const img = await loadImage(objectUrl);
		const size = 48;
		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const ctx = canvas.getContext("2d", { willReadFrequently: true });
		if (!ctx) {
			return null;
		}
		ctx.drawImage(img, 0, 0, size, size);

		const { data } = ctx.getImageData(0, 0, size, size);

		// 按 15° 分 24 个色相桶，用饱和度加权投票：
		// 直接取 RGB 平均值会被大面积背景稀释成灰，这样能挑出真正显眼的那一片颜色。
		const BINS = 24;
		const weight = new Float64Array(BINS);
		const sinSum = new Float64Array(BINS);
		const cosSum = new Float64Array(BINS);
		let totalWeight = 0;

		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] < 128) {
				continue;
			}
			const { hue, saturation, lightness } = rgbToHsl(
				data[i],
				data[i + 1],
				data[i + 2],
			);
			// 跳过近黑、近白、以及几乎无色的像素
			if (saturation < 0.18 || lightness < 0.08 || lightness > 0.96) {
				continue;
			}
			const bin = Math.floor(hue / 15) % BINS;
			const radians = (hue * Math.PI) / 180;
			weight[bin] += saturation;
			sinSum[bin] += saturation * Math.sin(radians);
			cosSum[bin] += saturation * Math.cos(radians);
			totalWeight += saturation;
		}

		// 整张图几乎没有彩色 → 不强行取色，保持原样
		if (totalWeight < data.length / 4 / 40) {
			return null;
		}

		let best = 0;
		for (let i = 1; i < BINS; i++) {
			if (weight[i] > weight[best]) {
				best = i;
			}
		}

		// 取主色桶及其左右邻居做加权圆周平均，避免 0°/360° 附近抖动
		let w = 0;
		let s = 0;
		let c = 0;
		for (const bin of [best - 1, best, best + 1]) {
			const idx = (bin + BINS) % BINS;
			w += weight[idx];
			s += sinSum[idx];
			c += cosSum[idx];
		}
		if (w <= 0) {
			return null;
		}

		let hue = (Math.atan2(s, c) * 180) / Math.PI;
		if (hue < 0) {
			hue += 360;
		}
		return Math.round(hue) % 360;
	} catch {
		return null;
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}

/** RGB(0-255) → HSL，供取色使用 */
function rgbToHsl(
	r255: number,
	g255: number,
	b255: number,
): { hue: number; saturation: number; lightness: number } {
	const r = r255 / 255;
	const g = g255 / 255;
	const b = b255 / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const delta = max - min;
	const lightness = (max + min) / 2;

	if (delta === 0) {
		return { hue: 0, saturation: 0, lightness };
	}

	const saturation = delta / (1 - Math.abs(2 * lightness - 1));
	let hue: number;
	if (max === r) {
		hue = ((g - b) / delta) % 6;
	} else if (max === g) {
		hue = (b - r) / delta + 2;
	} else {
		hue = (r - g) / delta + 4;
	}
	hue *= 60;
	if (hue < 0) {
		hue += 360;
	}
	return { hue, saturation, lightness };
}

async function applyDynamicHue(blob: Blob): Promise<void> {
	if (typeof window === "undefined" || getThemeColorMode() !== "auto") {
		return;
	}
	const hue = await extractHue(blob);
	if (hue === null) {
		return;
	}
	setHue(hue);
	window.dispatchEvent(
		new CustomEvent<number>(THEME_HUE_EVENT, { detail: hue }),
	);
}

/** 切回「动态」时，用当前壁纸重新算一次色相，不必重新下载壁纸 */
export async function refreshDynamicHue(): Promise<void> {
	if (currentWallpaperBlob) {
		await applyDynamicHue(currentWallpaperBlob);
	}
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error("图片加载失败"));
		img.src = src;
	});
}

function readFileAsDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error ?? new Error("读取文件失败"));
		reader.readAsDataURL(file);
	});
}

/**
 * 把用户上传的图片压到最长边 MAX_EDGE，转成 JPEG data URL 存进 localStorage。
 * 抛出 Error 时 message 已是可直接展示的文案 key 之外的兜底信息。
 */
export async function fileToWallpaperDataUrl(file: File): Promise<string> {
	if (!file.type.startsWith("image/")) {
		throw new Error("WALLPAPER_ERROR_NOT_IMAGE");
	}

	const raw = await readFileAsDataUrl(file);
	const img = await loadImage(raw);

	const naturalWidth = img.naturalWidth || img.width;
	const naturalHeight = img.naturalHeight || img.height;
	if (!naturalWidth || !naturalHeight) {
		throw new Error("WALLPAPER_ERROR_DECODE");
	}

	const scale = Math.min(1, MAX_EDGE / Math.max(naturalWidth, naturalHeight));
	const width = Math.round(naturalWidth * scale);
	const height = Math.round(naturalHeight * scale);

	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;

	const ctx = canvas.getContext("2d");
	if (!ctx) {
		throw new Error("WALLPAPER_ERROR_CANVAS");
	}
	ctx.drawImage(img, 0, 0, width, height);

	const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
	if (dataUrl.length > MAX_DATA_URL_LENGTH) {
		throw new Error("WALLPAPER_ERROR_TOO_LARGE");
	}
	return dataUrl;
}

/**
 * 调试入口：在浏览器控制台执行 `__wallpaperDebug()` 查看壁纸与配色状态。
 * 排查「动态取色好像没生效」时，先看 themeColorMode 是不是 manual。
 */
if (typeof window !== "undefined") {
	(window as unknown as Record<string, unknown>).__wallpaperDebug = () => ({
		wallpaperMode: getWallpaperMode(),
		themeColorMode: getThemeColorMode(),
		hasWallpaperBlob: Boolean(currentWallpaperBlob),
		wallpaperSrc: currentWallpaperSrc
			? `${currentWallpaperSrc.slice(0, 64)}…`
			: null,
		currentHue: document.documentElement.style.getPropertyValue("--hue"),
	});
}
