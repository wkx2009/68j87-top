import Key from "../i18nKey";
import type { Translation } from "../translation";

export const ja: Translation = {
	[Key.home]: "Home",
	[Key.about]: "About",
	[Key.archive]: "Archive",
	[Key.search]: "検索",

	[Key.tags]: "タグ",
	[Key.categories]: "カテゴリ",
	[Key.recentPosts]: "最近の投稿",

	[Key.comments]: "コメント",

	[Key.untitled]: "タイトルなし",
	[Key.uncategorized]: "カテゴリなし",
	[Key.noTags]: "タグなし",

	[Key.wordCount]: "文字",
	[Key.wordsCount]: "文字",
	[Key.minuteCount]: "分",
	[Key.minutesCount]: "分",
	[Key.postCount]: "件の投稿",
	[Key.postsCount]: "件の投稿",

	[Key.themeColor]: "テーマカラー",

	[Key.lightMode]: "ライト",
	[Key.darkMode]: "ダーク",
	[Key.systemMode]: "システム",

	[Key.more]: "もっと",

	[Key.author]: "作者",
	[Key.publishedAt]: "公開日",
	[Key.license]: "ライセンス",

	/* Wallpaper */
	[Key.wallpaper]: "背景画像",
	[Key.wallpaperAnime]: "二次元",
	[Key.wallpaperBing]: "マイクロソフト",
	[Key.wallpaperSolid]: "単色",
	[Key.wallpaperCustom]: "カスタム",
	[Key.wallpaperNone]: "なし",
	[Key.wallpaperCustomUrl]: "画像 URL を貼り付け",
	[Key.wallpaperUpload]: "画像をアップロード",
	[Key.wallpaperApply]: "適用",
	[Key.wallpaperRandom]: "シャッフル",
	[Key.wallpaperSolidHint]: "テーマカラーとライト・ダークに追従",
	[Key.wallpaperNoneHint]: "白黒のみ、ライト・ダークに追従",
	[Key.wallpaperErrorUrl]:
		"URL が正しくありません（http(s):// または / で始まる必要があります）",
	[Key.wallpaperErrorImage]: "画像を読み込めませんでした",
	[Key.wallpaperErrorTooLarge]:
		"画像が大きすぎます（圧縮後も上限を超えています）",
	[Key.wallpaperErrorNotImage]: "画像ファイルを選択してください",

	[Key.wallpaperSave]: "壁紙を保存",
	[Key.wallpaperSaveOpened]:
		"新しいタブで開きました。右クリックで保存してください",
	[Key.wallpaperSaveFailed]:
		"直接保存できませんでした。右クリックで保存してください",

	[Key.themeColorAuto]: "自動",
	[Key.themeColorManual]: "カスタム",
	[Key.themeColorAutoHint]: "現在の壁紙から色を抽出します",

	[Key.themeColorManualHint]:
		"手動調整中。壁紙を変えてもテーマ色は変わりません",
};
