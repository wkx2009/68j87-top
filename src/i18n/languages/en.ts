import Key from "../i18nKey";
import type { Translation } from "../translation";

export const en: Translation = {
	[Key.home]: "Home",
	[Key.about]: "About",
	[Key.archive]: "Archive",
	[Key.search]: "Search",

	[Key.tags]: "Tags",
	[Key.categories]: "Categories",
	[Key.recentPosts]: "Recent Posts",

	[Key.comments]: "Comments",

	[Key.untitled]: "Untitled",
	[Key.uncategorized]: "Uncategorized",
	[Key.noTags]: "No Tags",

	[Key.wordCount]: "word",
	[Key.wordsCount]: "words",
	[Key.minuteCount]: "minute",
	[Key.minutesCount]: "minutes",
	[Key.postCount]: "post",
	[Key.postsCount]: "posts",

	[Key.themeColor]: "Theme Color",

	[Key.lightMode]: "Light",
	[Key.darkMode]: "Dark",
	[Key.systemMode]: "System",

	[Key.more]: "More",

	[Key.author]: "Author",
	[Key.publishedAt]: "Published at",
	[Key.license]: "License",

	/* Wallpaper */
	[Key.wallpaper]: "Wallpaper",
	[Key.wallpaperAnime]: "Anime",
	[Key.wallpaperBing]: "Microsoft",
	[Key.wallpaperSolid]: "Solid",
	[Key.wallpaperCustom]: "Custom",
	[Key.wallpaperNone]: "None",
	[Key.wallpaperCustomUrl]: "Paste an image URL",
	[Key.wallpaperUpload]: "Upload image",
	[Key.wallpaperApply]: "Apply",
	[Key.wallpaperRandom]: "Shuffle",
	[Key.wallpaperSolidHint]: "Follows the theme color and light/dark mode",
	[Key.wallpaperNoneHint]: "Plain black and white, follows light/dark mode",
	[Key.wallpaperErrorUrl]: "Invalid URL — must start with http(s):// or /",
	[Key.wallpaperErrorImage]: "Failed to load the image, try another one",
	[Key.wallpaperErrorTooLarge]: "Image is too large even after compression",
	[Key.wallpaperErrorNotImage]: "Please choose an image file",

	[Key.wallpaperSave]: "Save wallpaper",
	[Key.wallpaperSaveOpened]: "Opened in a new tab — right-click to save",
	[Key.wallpaperSaveFailed]: "Could not save directly, try right-click",

	[Key.themeColorAuto]: "Dynamic",
	[Key.themeColorManual]: "Custom",
	[Key.themeColorAutoHint]: "Color picked from the current wallpaper",

	[Key.themeColorManualHint]:
		"Manual — changing the wallpaper won't change the theme",
};
