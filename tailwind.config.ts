import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class", // 👈 시스템 설정 무시하고 '버튼'으로만 제어하겠다는 뜻!
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
