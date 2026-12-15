module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        black: "#0F1115",
        ink: "#1A1D24",
        yellow: "#F7B928",
        "yellow-soft": "#FDE9B0",
        "yellow-pale": "#FFF7DB",
        white: "#FFFFFF",
        bg: "#F6F7F9",
        border: "#E7E9EE",
        muted: "#6B7280",
        success: { bg: "#DCFCE7", text: "#166534" },
        danger: { bg: "#FEE2E2", text: "#B91C1C", solid: "#B91C1C" },
      },
      borderRadius: { card: "16px" },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      boxShadow: { card: "0 5px 18px rgb(16 24 40 / 5%)" },
    },
  },
};
