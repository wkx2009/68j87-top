/** @type {import('tailwindcss').Config} */
const defaultTheme = require("tailwindcss/defaultTheme")
module.exports = {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue,mjs}"],
  darkMode: "class", // allows toggling dark mode manually
  theme: {
    extend: {
      fontFamily: {
        // MiSans 自托管（见 src/layouts/Layout.astro 的 import），
        // 后面是中文系统字体兜底，最后是默认的无衬线栈
        sans: [
          '"MiSans Normal"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          ...defaultTheme.fontFamily.sans,
        ],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
}
