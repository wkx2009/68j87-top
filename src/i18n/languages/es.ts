import Key from "../i18nKey";
import type { Translation } from "../translation";

export const es: Translation = {
	[Key.home]: "Inicio",
	[Key.about]: "Sobre mí",
	[Key.archive]: "Archivo",
	[Key.search]: "Buscar",

	[Key.tags]: "Etiquetas",
	[Key.categories]: "Categorías",
	[Key.recentPosts]: "Publicaciones recientes",

	[Key.comments]: "Comentarios",

	[Key.untitled]: "Sin título",
	[Key.uncategorized]: "Sin categoría",
	[Key.noTags]: "Sin etiquetas",

	[Key.wordCount]: "palabra",
	[Key.wordsCount]: "palabras",
	[Key.minuteCount]: "minuto",
	[Key.minutesCount]: "minutos",
	[Key.postCount]: "publicación",
	[Key.postsCount]: "publicaciones",

	[Key.themeColor]: "Color del tema",

	[Key.lightMode]: "Claro",
	[Key.darkMode]: "Oscuro",
	[Key.systemMode]: "Sistema",

	[Key.more]: "Más",

	[Key.author]: "Autor",
	[Key.publishedAt]: "Publicado el",
	[Key.license]: "Licencia",

	/* Wallpaper */
	[Key.wallpaper]: "Fondo",
	[Key.wallpaperAnime]: "Anime",
	[Key.wallpaperBing]: "Microsoft",
	[Key.wallpaperSolid]: "Color sólido",
	[Key.wallpaperCustom]: "Personalizado",
	[Key.wallpaperNone]: "Ninguno",
	[Key.wallpaperCustomUrl]: "Pega una URL de imagen",
	[Key.wallpaperUpload]: "Subir imagen",
	[Key.wallpaperApply]: "Aplicar",
	[Key.wallpaperRandom]: "Aleatorio",
	[Key.wallpaperSolidHint]: "Sigue el color del tema y el modo claro/oscuro",
	[Key.wallpaperNoneHint]: "Solo blanco y negro, sigue el modo claro/oscuro",
	[Key.wallpaperErrorUrl]: "URL no válida: debe empezar por http(s):// o /",
	[Key.wallpaperErrorImage]: "No se pudo cargar la imagen",
	[Key.wallpaperErrorTooLarge]:
		"La imagen es demasiado grande incluso comprimida",
	[Key.wallpaperErrorNotImage]: "Elige un archivo de imagen",

	[Key.wallpaperSave]: "Guardar fondo",
	[Key.wallpaperSaveOpened]:
		"Abierto en una pestaña nueva: clic derecho para guardar",
	[Key.wallpaperSaveFailed]: "No se pudo guardar directamente",

	[Key.themeColorAuto]: "Dinámico",
	[Key.themeColorManual]: "Personalizado",
	[Key.themeColorAutoHint]: "Color extraído del fondo actual",

	[Key.themeColorManualHint]:
		"Ajuste manual: cambiar el fondo no cambia el tema",
};
