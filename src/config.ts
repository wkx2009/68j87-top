import type {
	ExpressiveCodeConfig,
	LicenseConfig,
	NavBarConfig,
	ProfileConfig,
	SiteConfig,
} from "./types/config";
import { LinkPreset } from "./types/config";

export const siteConfig: SiteConfig = {
	title: "wkx2009的边角料工坊",
	subtitle: "正在施工中...",
	lang: "zh_CN",
	themeColor: {
		hue: 250,
		fixed: false,
	},
	banner: {       //默认背景横幅，不建议和API背景系统同时打开
		enable: false,
		src: "/images/default-banner.webp",
		position: "center",
		credit: {
			enable: false,
			text: "",
			url: "",
		},
	},
	// API 背景系统
	apibanner: {
		enable: true,
		defaultSrc: "/images/default-banner.webp",
		// 首次访问（本地无记录）时使用的壁纸模式：anime / bing / solid / custom / none
		defaultMode: "anime",
		// 二次元壁纸 API（按顺序尝试，全部失败回退 defaultSrc）
		animeApiList: ["https://api.yppp.net/api.php"],
		// 微软必应壁纸 API（按顺序尝试，全部失败回退 defaultSrc）
		bingApiList: [
			// 每一跳都带 CORS 头，可以取到图片字节 → 动态取色 / 精确保存都可用
			"https://bing.biturl.top/?resolution=1920&format=image&index=0&mkt=zh-CN",
			// 兜底：该接口的重定向没有 CORS 头，只能当图片显示（无法取色 / 精确保存）
			"https://api.xsot.cn/bing?jump=true",
		],
	},
	toc: {
		enable: true,
		depth: 2,
	},
	favicon: [
		{
			src: '/images/icon.png',
			theme: 'light',
			sizes: '32x32',
		}
	],
};

export const navBarConfig: NavBarConfig = {
	links: [
		LinkPreset.Home,
		LinkPreset.Archive,
		LinkPreset.About,
		{
			name: "GitHub",
			url: "https://github.com/wkx2009",
			external: true,
		},
	],
};

export const profileConfig: ProfileConfig = {
	avatar: "/images/avatar.webp",
	name: "wkx2009",
	bio: "逸一时误一世",
	links: [
		{
			name: "Bilibili",
			icon: "fa6-brands:bilibili",
			url: "https://bilibili.com",
		},
		{
			name: "Steam",
			icon: "fa6-brands:steam",
			url: "https://store.steampowered.com",
		},
		{
			name: "GitHub",
			icon: "fa6-brands:github",
			url: "https://github.com/wkx2009/68j87-top",
		},
	],
};

export const licenseConfig: LicenseConfig = {
	enable: true,
	name: "CC BY 4.0",
	url: "https://creativecommons.org/licenses/by/4.0/",
};

export const expressiveCodeConfig: ExpressiveCodeConfig = {
	theme: "github-dark",
};