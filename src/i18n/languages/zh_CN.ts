import Key from "../i18nKey";
import type { Translation } from "../translation";

export const zh_CN: Translation = {
	[Key.home]: "主页",
	[Key.about]: "关于",
	[Key.archive]: "目录",
	[Key.search]: "搜索",

	[Key.tags]: "标签",
	[Key.categories]: "分类",
	[Key.recentPosts]: "最新文章",

	[Key.comments]: "评论",

	[Key.untitled]: "无标题",
	[Key.uncategorized]: "未分类",
	[Key.noTags]: "无标签",

	[Key.wordCount]: "字",
	[Key.wordsCount]: "字",
	[Key.minuteCount]: "分钟",
	[Key.minutesCount]: "分钟",
	[Key.postCount]: "篇文章",
	[Key.postsCount]: "篇文章",

	[Key.themeColor]: "主题色",

	[Key.lightMode]: "亮色",
	[Key.darkMode]: "暗色",
	[Key.systemMode]: "跟随系统",

	[Key.more]: "更多",

	[Key.author]: "作者",
	[Key.publishedAt]: "发布于",
	[Key.license]: "许可协议",

	/* Wallpaper */
	[Key.wallpaper]: "背景壁纸",
	[Key.wallpaperAnime]: "二次元",
	[Key.wallpaperBing]: "微软",
	[Key.wallpaperSolid]: "纯色",
	[Key.wallpaperCustom]: "自定义",
	[Key.wallpaperNone]: "无壁纸",
	[Key.wallpaperCustomUrl]: "粘贴图片链接",
	[Key.wallpaperUpload]: "上传图片",
	[Key.wallpaperApply]: "应用",
	[Key.wallpaperRandom]: "换一张",
	[Key.wallpaperSolidHint]: "跟随主题色与明暗模式",
	[Key.wallpaperNoneHint]: "纯黑白，跟随明暗模式",
	[Key.wallpaperErrorUrl]: "链接格式不对，需以 http(s):// 或 / 开头",
	[Key.wallpaperErrorImage]: "图片加载失败，换一张试试",
	[Key.wallpaperErrorTooLarge]: "图片太大，压缩后仍超出存储上限",
	[Key.wallpaperErrorNotImage]: "请选择图片文件",

	[Key.wallpaperSave]: "保存壁纸",
	[Key.wallpaperSaveOpened]: "已在新标签页打开，右键即可保存",
	[Key.wallpaperSaveFailed]: "无法直接保存，请右键图片另存为",

	[Key.themeColorAuto]: "动态",
	[Key.themeColorManual]: "自定义",
	[Key.themeColorAutoHint]: "主题色从当前壁纸中提取",

	[Key.themeColorManualHint]: "手动调节中，更换壁纸不会改变主题色",
};
