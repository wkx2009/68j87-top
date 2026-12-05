<script lang="ts">
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import Icon from "@iconify/svelte";
import { getDefaultHue, getHue, setHue } from "@utils/setting-utils";
import {
	applyWallpaper,
	fileToWallpaperDataUrl,
	getCustomWallpaper,
	getThemeColorMode,
	getWallpaperMode,
	randomizeWallpaper,
	refreshDynamicHue,
	saveCurrentWallpaper,
	setCustomWallpaper,
	setThemeColorMode,
	setWallpaperMode,
	THEME_HUE_EVENT,
	type ThemeColorMode,
} from "@utils/wallpaper-utils";
import { onMount } from "svelte";
import type { WallpaperMode } from "@/types/config";

// 显式声明一个「不含索引签名」的空 props 类型。
// 若让 Astro 自行推导，会得到 Record<string, never>（带索引签名），
// 从而把 client:only 这类指令也拒绝掉，导致 astro check 报类型错误。
type Props = { [key: string]: never } | object;
const _props: Props = $props();

let hue = $state(getHue());
const defaultHue = getDefaultHue();

$effect(() => {
	setHue(hue);
});

let mode = $state<WallpaperMode>("anime");
let customSrc = $state("");
let customInput = $state("");
let busy = $state(false);
let error = $state("");
let saving = $state(false);
let saveHint = $state("");
let colorMode = $state<ThemeColorMode>("auto");

let open = $state(false);
let pinned = $state(false);
let wrapper: HTMLDivElement | undefined = $state();
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const wallpapers: { mode: WallpaperMode; icon: string; label: I18nKey }[] = [
	{
		mode: "anime",
		icon: "material-symbols:auto-awesome-outline",
		label: I18nKey.wallpaperAnime,
	},
	{
		mode: "bing",
		icon: "material-symbols:window-outline",
		label: I18nKey.wallpaperBing,
	},
	{
		mode: "solid",
		icon: "material-symbols:format-color-fill-outline",
		label: I18nKey.wallpaperSolid,
	},
	{
		mode: "custom",
		icon: "material-symbols:image-outline",
		label: I18nKey.wallpaperCustom,
	},
	{
		mode: "none",
		icon: "material-symbols:block-outline",
		label: I18nKey.wallpaperNone,
	},
];

onMount(() => {
	mode = getWallpaperMode();
	colorMode = getThemeColorMode();
	customSrc = getCustomWallpaper();
	// 存的是链接时才回填输入框，data URL 太长不用回填
	customInput = /^(https?:)?\/\//i.test(customSrc) ? customSrc : "";

	// 壁纸换图后若为动态配色，utils 会算出新色相并广播，这里同步到滑条
	const onHue = (event: Event) => {
		hue = (event as CustomEvent<number>).detail;
	};
	window.addEventListener(THEME_HUE_EVENT, onHue);

	const onPointerDown = (event: PointerEvent) => {
		if (wrapper && !wrapper.contains(event.target as Node)) {
			closePanel();
		}
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			closePanel();
		}
	};

	document.addEventListener("pointerdown", onPointerDown);
	document.addEventListener("keydown", onKeyDown);
	return () => {
		document.removeEventListener("pointerdown", onPointerDown);
		document.removeEventListener("keydown", onKeyDown);
		window.removeEventListener(THEME_HUE_EVENT, onHue);
		clearHide();
	};
});

function selectColorMode(next: ThemeColorMode) {
	colorMode = next;
	setThemeColorMode(next);
	if (next === "auto") {
		// 用当前壁纸重新取色，不重新下载
		void refreshDynamicHue();
	}
}

/** 手动拖动滑条即视为切到自定义模式 */
function onHueInput() {
	if (colorMode === "auto") {
		colorMode = "manual";
		setThemeColorMode("manual");
	}
}

function clearHide() {
	if (hideTimer) {
		clearTimeout(hideTimer);
		hideTimer = undefined;
	}
}

/** 悬停即开，不需要等待 */
function openPanel() {
	clearHide();
	open = true;
}

/** 鼠标移出后留一点缓冲，方便把指针移进面板 */
function scheduleHide() {
	if (pinned) {
		return;
	}
	clearHide();
	hideTimer = setTimeout(() => {
		open = false;
	}, 220);
}

function closePanel() {
	clearHide();
	open = false;
	pinned = false;
}

/** 点击：固定 / 取消固定。触摸设备上 tap 也能稳定打开。 */
function togglePin() {
	if (pinned) {
		closePanel();
		return;
	}
	clearHide();
	pinned = true;
	open = true;
}

function resetHue() {
	hue = getDefaultHue();
}

function selectMode(next: WallpaperMode) {
	mode = next;
	error = "";
	setWallpaperMode(next);
	applyWallpaper();
}

function shuffle() {
	error = "";
	saveHint = "";
	randomizeWallpaper();
}

async function saveWallpaper() {
	saving = true;
	saveHint = "";
	try {
		const result = await saveCurrentWallpaper();
		if (result === "opened") {
			saveHint = i18n(I18nKey.wallpaperSaveOpened);
		}
	} catch {
		saveHint = i18n(I18nKey.wallpaperSaveFailed);
	} finally {
		saving = false;
	}
}

function applyCustom() {
	const url = customInput.trim();
	if (!url) {
		error = i18n(I18nKey.wallpaperErrorUrl);
		return;
	}
	if (!/^(https?:\/\/|\/|data:image\/)/i.test(url)) {
		error = i18n(I18nKey.wallpaperErrorUrl);
		return;
	}
	setCustomWallpaper(url);
	customSrc = url;
	selectMode("custom");
}

function errorMessage(code: string): string {
	switch (code) {
		case "WALLPAPER_ERROR_NOT_IMAGE":
			return i18n(I18nKey.wallpaperErrorNotImage);
		case "WALLPAPER_ERROR_TOO_LARGE":
			return i18n(I18nKey.wallpaperErrorTooLarge);
		default:
			return i18n(I18nKey.wallpaperErrorImage);
	}
}

async function onFileChange(event: Event) {
	const input = event.currentTarget as HTMLInputElement;
	const file = input.files?.[0];
	if (!file) {
		return;
	}

	busy = true;
	error = "";
	try {
		const dataUrl = await fileToWallpaperDataUrl(file);
		setCustomWallpaper(dataUrl);
		customSrc = dataUrl;
		selectMode("custom");
	} catch (err) {
		error = errorMessage(err instanceof Error ? err.message : "");
	} finally {
		busy = false;
		// 允许重复选择同一个文件
		input.value = "";
	}
}
</script>

<div class="relative z-50" bind:this={wrapper} role="menu" tabindex="-1"
     onmouseenter={openPanel} onmouseleave={scheduleHide} onfocusin={openPanel}>
    <button aria-label="Display Settings" aria-haspopup="true" aria-expanded={open} aria-controls="display-setting"
            class="btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90" id="display-settings-switch"
            onclick={togglePin}>
        <Icon icon="material-symbols:palette-outline" class="text-[1.25rem]"></Icon>
    </button>

    <div id="display-setting" class="absolute transition top-11 -right-2 pt-4"
         class:float-panel-closed={!open}>
        <div class="card-base float-panel px-4 py-4 w-80 max-w-[calc(100vw-2.5rem)]">
            <div class="max-h-[min(70vh,34rem)] overflow-y-auto overflow-x-hidden pr-1 -mr-1">
                <div class="flex flex-row gap-2 mb-3 items-center justify-between">
                    <div class="flex gap-2 font-bold text-lg text-neutral-900 dark:text-neutral-100 transition relative ml-3
                        before:w-1 before:h-4 before:rounded-md before:bg-[var(--primary)]
                        before:absolute before:-left-3 before:top-[0.33rem]"
                    >
                        {i18n(I18nKey.themeColor)}
                        <button aria-label="Reset to Default" class="btn-regular w-7 h-7 rounded-md  active:scale-90 will-change-transform"
                                class:opacity-0={hue === defaultHue} class:pointer-events-none={hue === defaultHue} onclick={resetHue}>
                            <div class="text-[var(--btn-content)]">
                                <Icon icon="fa6-solid:arrow-rotate-left" class="text-[0.875rem]"></Icon>
                            </div>
                        </button>
                    </div>
                    <div class="flex gap-1">
                        <div id="hueValue" class="transition bg-[var(--btn-regular-bg)] w-10 h-7 rounded-md flex justify-center
                        font-bold text-sm items-center text-[var(--btn-content)]">
                            {hue}
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2 mb-3">
                    <button aria-label={i18n(I18nKey.themeColorAuto)} title={i18n(I18nKey.themeColorAuto)}
                            class="btn-plain scale-animation rounded-lg h-9 px-2 gap-2 text-sm font-medium active:scale-95"
                            class:current-theme-btn={colorMode === "auto"}
                            onclick={() => selectColorMode("auto")}>
                        <Icon icon="material-symbols:auto-awesome-outline" class="text-[1.05rem] shrink-0"></Icon>
                        <span class="truncate">{i18n(I18nKey.themeColorAuto)}</span>
                    </button>
                    <button aria-label={i18n(I18nKey.themeColorManual)} title={i18n(I18nKey.themeColorManual)}
                            class="btn-plain scale-animation rounded-lg h-9 px-2 gap-2 text-sm font-medium active:scale-95"
                            class:current-theme-btn={colorMode === "manual"}
                            onclick={() => selectColorMode("manual")}>
                        <Icon icon="material-symbols:tune" class="text-[1.05rem] shrink-0"></Icon>
                        <span class="truncate">{i18n(I18nKey.themeColorManual)}</span>
                    </button>
                </div>
                <div class="w-full h-6 px-1 bg-[oklch(0.80_0.10_0)] dark:bg-[oklch(0.70_0.10_0)] rounded select-none"
                     class:opacity-50={colorMode === "auto"}>
                    <input aria-label={i18n(I18nKey.themeColor)} type="range" min="0" max="360" bind:value={hue}
                           class="slider" id="colorSlider" step="5" style="width: 100%" oninput={onHueInput}>
                </div>
                {#if colorMode === "auto"}
                    <p class="mt-2 text-xs leading-relaxed text-black/45 dark:text-white/45">
                        {i18n(I18nKey.themeColorAutoHint)}
                    </p>
                {:else}
                    <p class="mt-2 text-xs leading-relaxed text-black/45 dark:text-white/45">
                        {i18n(I18nKey.themeColorManualHint)}
                    </p>
                {/if}

                <!-- 背景壁纸 -->
                <div class="mt-5 pt-4 border-t border-[var(--line-color)]">
                    <div class="flex flex-row items-center justify-between mb-3">
                        <div class="flex gap-2 font-bold text-lg text-neutral-900 dark:text-neutral-100 transition relative ml-3
                            before:w-1 before:h-4 before:rounded-md before:bg-[var(--primary)]
                            before:absolute before:-left-3 before:top-[0.33rem]"
                        >
                            {i18n(I18nKey.wallpaper)}
                        </div>
                        <div class="flex gap-1 items-center">
                            {#if mode !== "solid" && mode !== "none"}
                                <button aria-label={i18n(I18nKey.wallpaperSave)} title={i18n(I18nKey.wallpaperSave)}
                                        class="btn-regular w-7 h-7 rounded-md active:scale-90 will-change-transform"
                                        class:opacity-60={saving} class:pointer-events-none={saving}
                                        onclick={saveWallpaper}>
                                    <div class="text-[var(--btn-content)]">
                                        <Icon icon="material-symbols:download-outline" class="text-[0.875rem]"></Icon>
                                    </div>
                                </button>
                            {/if}
                            {#if mode === "anime" || mode === "bing"}
                                <button aria-label={i18n(I18nKey.wallpaperRandom)} title={i18n(I18nKey.wallpaperRandom)}
                                        class="btn-regular w-7 h-7 rounded-md active:scale-90 will-change-transform" onclick={shuffle}>
                                    <div class="text-[var(--btn-content)]">
                                        <Icon icon="fa6-solid:shuffle" class="text-[0.875rem]"></Icon>
                                    </div>
                                </button>
                            {/if}
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        {#each wallpapers as item, index (item.mode)}
                            <button aria-label={i18n(item.label)} title={i18n(item.label)}
                                    class="btn-plain scale-animation rounded-lg h-9 px-2 gap-2 text-sm font-medium active:scale-95"
                                    class:current-theme-btn={mode === item.mode}
                                    class:col-span-2={index === wallpapers.length - 1}
                                    onclick={() => selectMode(item.mode)}>
                                <Icon icon={item.icon} class="text-[1.05rem] shrink-0"></Icon>
                                <span class="truncate">{i18n(item.label)}</span>
                            </button>
                        {/each}
                    </div>

                    {#if saveHint}
                        <p class="mt-2 text-xs leading-relaxed text-black/45 dark:text-white/45">{saveHint}</p>
                    {/if}

                    {#if mode === "solid"}
                        <p class="mt-3 text-xs leading-relaxed text-black/45 dark:text-white/45">
                            {i18n(I18nKey.wallpaperSolidHint)}
                        </p>
                    {:else if mode === "none"}
                        <p class="mt-3 text-xs leading-relaxed text-black/45 dark:text-white/45">
                            {i18n(I18nKey.wallpaperNoneHint)}
                        </p>
                    {:else if mode === "custom"}
                        <div class="mt-3 flex flex-col gap-2">
                            <input type="url" id="wallpaper-custom-url" name="wallpaper-custom-url"
                                   bind:value={customInput} placeholder={i18n(I18nKey.wallpaperCustomUrl)}
                                   aria-label={i18n(I18nKey.wallpaperCustomUrl)}
                                   class="w-full h-9 px-3 rounded-lg text-sm bg-[var(--btn-regular-bg)] text-[var(--btn-content)]
                                          placeholder:text-black/40 dark:placeholder:text-white/40 outline-none
                                          focus:ring-2 focus:ring-[var(--primary)] transition"
                                   onkeydown={(e) => { if (e.key === "Enter") applyCustom(); }}
                            />
                            <div class="flex gap-2">
                                <button class="btn-regular rounded-lg h-9 px-3 text-sm font-medium flex-1 active:scale-95"
                                        onclick={applyCustom}>
                                    {i18n(I18nKey.wallpaperApply)}
                                </button>
                                <label class="btn-regular rounded-lg h-9 px-3 text-sm font-medium flex-1 cursor-pointer active:scale-95"
                                       class:opacity-60={busy} class:pointer-events-none={busy}>
                                    <Icon icon="material-symbols:upload-outline" class="text-[1rem] mr-1"></Icon>
                                    {i18n(I18nKey.wallpaperUpload)}
                                    <input type="file" id="wallpaper-upload" name="wallpaper-upload"
                                           aria-label={i18n(I18nKey.wallpaperUpload)}
                                           accept="image/*" class="hidden" onchange={onFileChange} />
                                </label>
                            </div>
                            {#if busy}
                                <p class="text-xs text-black/45 dark:text-white/45">
                                    <Icon icon="fa6-solid:spinner" class="animate-spin mr-1"></Icon>
                                </p>
                            {/if}
                            {#if error}
                                <p class="text-xs leading-relaxed text-red-500">{error}</p>
                            {/if}
                            {#if customSrc}
                                <div aria-hidden="true" class="h-16 rounded-lg bg-cover bg-center border border-[var(--line-color)]"
                                     style={`background-image:url("${customSrc}")`}></div>
                            {/if}
                        </div>
                    {/if}
                </div>
            </div>
        </div>
    </div>
</div>

<style lang="stylus">
    #display-setting
      input[type="range"]
        -webkit-appearance none
        height 1.5rem
        background-image var(--color-selection-bar)
        transition background-image 0.15s ease-in-out

        /* Input Thumb */
        &::-webkit-slider-thumb
          -webkit-appearance none
          height 1rem
          width 0.5rem
          border-radius 0.125rem
          background rgba(255, 255, 255, 0.7)
          box-shadow none
          &:hover
            background rgba(255, 255, 255, 0.8)
          &:active
            background rgba(255, 255, 255, 0.6)

        &::-moz-range-thumb
          -webkit-appearance none
          height 1rem
          width 0.5rem
          border-radius 0.125rem
          border-width 0
          background rgba(255, 255, 255, 0.7)
          box-shadow none
          &:hover
            background rgba(255, 255, 255, 0.8)
          &:active
            background rgba(255, 255, 255, 0.6)

        &::-ms-thumb
          -webkit-appearance none
          height 1rem
          width 0.5rem
          border-radius 0.125rem
          background rgba(255, 255, 255, 0.7)
          box-shadow none
          &:hover
            background rgba(255, 255, 255, 0.8)
          &:active
            background rgba(255, 255, 255, 0.6)

</style>
