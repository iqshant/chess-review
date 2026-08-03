/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        void: "#121212",       // main app background
        panel: "#1A1815",      // card / panel surface, one step up from void
        panel2: "#211F1A",     // hover / raised surface
        hairline: "rgba(212,175,55,0.14)",
        gold: {
          DEFAULT: "#D4AF37",
          bright: "#E8C874",
          dim: "#8A7530",
        },
        ink: {
          DEFAULT: "#EDEAE3",  // primary text, warm off-white
          muted: "#938F82",    // secondary text, warm gray
          faint: "#5C584E",
        },
        eval: {
          white: "#EDEAE3",
          black: "#2A2824",
        },
        move: {
          best: "#4C9F70",
          excellent: "#5B8A72",
          good: "#8AA872",
          inaccuracy: "#D9A441",
          mistake: "#D97B3F",
          blunder: "#C1503F",
          miss: "#B24A6B",
          great: "#3FA6C7",
          brilliant: "#3FC7C1",
        },
      },
      fontFamily: {
        display: ["'Playfair Display'", "serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        goldline: "0 0 0 1px rgba(212,175,55,0.18)",
        lift: "0 12px 32px -12px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
};
