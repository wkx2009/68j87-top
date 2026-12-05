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

export function isWallpaperMode(value: unknown): value is WallpaperMode {
	return (
		typeof value === "string" &&
		(WALLPAPER_MODES as string[]).includes(value)
	);
}

export function getWallpaperMode(): WallpaperMode {
	if (typeof localStorage === "undefined") {
		return siteConfig.apibanner.defaultMode;
	}
	const stored = localStorage.getItem(MODE_KEY);
	return isWallpaperMode(stored)
		? stored
		: siteConfig.apibanner.defaultMode;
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
	bg.style.backgroundAttachment = "fixed";
	bg.style.backgroundRepeat = "no-repeat";
}

function loadFirstAvailable(
	bg: HTMLElement,
	sources: string[],
	fallback: string,
	token: number,
): void {
	let index = 0;

	const tryNext = (): void => {
		if (token !== applyToken) {
			return;
		}
		if (index >= sources.length) {
			bg.style.backgroundImage = `url("${fallback}")`;
			return;
		}

		const src = sources[index++];
		const img = new Image();

		img.onload = (): void => {
			if (token !== applyToken) {
				return;
			}
			bg.style.backgroundImage = `url("${src}")`;
		};
		img.onerror = tryNext;
		img.src = src;
	};

	tryNext();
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

	const { enable, defaultSrc, animeApiList, bingApiList } = siteConfig.apibanner;
	const randomize = options?.randomize ?? false;
	const bust = (list: string[]): string[] =>
		randomize ? list.map(withCacheBuster) : list;

	// 每次切换先清空上一次的图片，避免旧壁纸残留
	bg.style.backgroundImage = "none";
	bg.style.backgroundColor = "transparent";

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
