// ✏️ CANVA 101: TIPS AND HOW-TOS
// Each guide gets a card on /canva-101 and its own page at /canva-101/<slug>.
// These are sample guides to show the layout: swap in your own steps,
// and add screenshots or a video when you have them.

export type Level = "Beginner" | "Pro";

export type CategoryKey = "basics" | "brand-kit" | "reels" | "carousels" | "templates" | "shortcuts";

export const CATEGORIES: { key: CategoryKey; label: string; color: string; ink: string }[] = [
  { key: "basics", label: "Basics", color: "#dcbdb8", ink: "#4a2f27" },
  { key: "brand-kit", label: "Brand kit", color: "#b9c8f2", ink: "#2f3f5e" },
  { key: "reels", label: "Reels & video", color: "#4a2f27", ink: "#f6f0e6" },
  { key: "carousels", label: "Carousels", color: "#8ea7bf", ink: "#1f2c3d" },
  { key: "templates", label: "Templates", color: "#c79f9b", ink: "#36211b" },
  { key: "shortcuts", label: "Shortcuts & hacks", color: "#46608a", ink: "#f6f0e6" },
];

export type Guide = {
  slug: string;
  title: string;
  seoTitle: string;
  intro: string; // one line: what you'll make
  category: CategoryKey;
  level: Level;
  minutes: number;
  date: string; // YYYY-MM-DD, newest show first
  startHere?: boolean; // shown in the "Start here" row
  steps: { title: string; text: string }[];
  tip: string; // the "Bestie tip" callout
  template?: { label: string; href: string }; // "Use this template" button
};

export const GUIDES: Guide[] = [
  {
    slug: "set-up-your-brand-kit",
    title: "How to set up your Brand Kit in Canva",
    seoTitle: "How to Set Up Your Brand Kit in Canva (Step by Step)",
    intro: "Save your logo, colors and fonts once, and every design you make will look like you.",
    category: "brand-kit",
    level: "Beginner",
    minutes: 5,
    date: "2026-11-20",
    startHere: true,
    steps: [
      { title: "Open Brand Kit", text: "On the Canva home page, click Brand in the left menu, then Brand Kit." },
      { title: "Add your logo", text: "Upload your main logo, plus a simple version for small spaces like profile photos." },
      { title: "Add your colors", text: "Paste in your hex codes. Not sure what they are? Build your palette with our free Color palettes tool first." },
      { title: "Set your fonts", text: "Choose a font for titles, subtitles and body text so Canva suggests them every time." },
      { title: "Use it", text: "In any design, open the Brand tab on the left and click a color or font to apply it." },
    ],
    tip: "Name your colors (like \"Cocoa\" or \"Dusty rose\") so you never mix up two shades that look almost the same.",
    template: { label: "Browse brand-ready templates", href: "/templates" },
  },
  {
    slug: "seamless-instagram-carousel",
    title: "How to make a seamless Instagram carousel",
    seoTitle: "How to Make a Seamless Instagram Carousel in Canva",
    intro: "One long design that flows from slide to slide, so people keep swiping.",
    category: "carousels",
    level: "Pro",
    minutes: 10,
    date: "2026-11-18",
    steps: [
      { title: "Make a wide canvas", text: "Create a custom size of 5400 × 1350 px for 5 slides (1080 px per slide)." },
      { title: "Add guides", text: "Turn on rulers and add a guide every 1080 px so you can see where each slide ends." },
      { title: "Design across the lines", text: "Let photos, shapes and lines cross the guides. That's what makes it feel seamless." },
      { title: "Keep text away from the edges", text: "Leave space around each guide so no word gets cut in half." },
      { title: "Split and post", text: "Download as PNG, then split it into 5 images (Canva's \"Split\" or a free splitter app) and post them in order." },
    ],
    tip: "Put a small arrow or half a shape on the right edge of slide 1. It's the nudge that makes people swipe.",
    template: { label: "Use a carousel template", href: "/templates" },
  },
  {
    slug: "add-captions-to-reels",
    title: "How to add captions to your Reels in Canva",
    seoTitle: "How to Add Captions to Reels in Canva",
    intro: "Most people watch with the sound off, so captions keep them watching.",
    category: "reels",
    level: "Beginner",
    minutes: 6,
    date: "2026-11-15",
    startHere: true,
    steps: [
      { title: "Upload your clip", text: "Create a Reel (1080 × 1920 px) design and drag your video in." },
      { title: "Auto captions", text: "Select the video, click Captions, and let Canva write them for you." },
      { title: "Check every line", text: "Read them through and fix any words it misheard." },
      { title: "Style them", text: "Pick a font from your Brand Kit, add a soft background behind the text and keep it big." },
      { title: "Keep the safe zone", text: "Move captions up from the bottom so Instagram's buttons and caption don't cover them." },
    ],
    tip: "Two to four words on screen at a time is easiest to read on a phone.",
    template: { label: "Use a Reel cover template", href: "/templates" },
  },
  {
    slug: "resize-for-every-platform",
    title: "How to resize one design for Instagram, TikTok and Pinterest",
    seoTitle: "How to Resize a Canva Design for Instagram, TikTok and Pinterest",
    intro: "Make it once, then turn it into a post, a story and a pin in a few clicks.",
    category: "basics",
    level: "Beginner",
    minutes: 4,
    date: "2026-11-12",
    startHere: true,
    steps: [
      { title: "Start with your main design", text: "Finish your Instagram post (1080 × 1350 px) first." },
      { title: "Click Resize", text: "Choose Resize at the top and tick Instagram Story, TikTok and Pinterest Pin." },
      { title: "Copy, don't replace", text: "Pick \"Copy & resize\" so your original stays as it is." },
      { title: "Tidy each one", text: "Nudge text and photos so nothing sits at the very top or bottom of the tall versions." },
    ],
    tip: "Keep the most important words in the middle of the design. They'll survive every size.",
  },
  {
    slug: "edit-a-socials-bestie-template",
    title: "How to make a Socials Bestie template yours in 5 minutes",
    seoTitle: "How to Edit a Socials Bestie Canva Template",
    intro: "Swap in your colors, fonts, photos and words so it looks made for you.",
    category: "templates",
    level: "Beginner",
    minutes: 5,
    date: "2026-11-10",
    steps: [
      { title: "Open the template", text: "Click \"Use in Canva\" on any template in the library. Canva makes you your own copy." },
      { title: "Apply your Brand Kit", text: "Open Styles and click your brand to swap all the colors and fonts at once." },
      { title: "Replace the photos", text: "Drag your photo onto the old one and it fills the same frame." },
      { title: "Write your words", text: "Double-click any text to change it. Keep it short." },
      { title: "Save it as yours", text: "Rename the design so you can find it next time." },
    ],
    tip: "Duplicate the page before you change it, so you always have the original to go back to.",
    template: { label: "Browse templates", href: "/templates" },
  },
  {
    slug: "canva-shortcuts",
    title: "10 Canva shortcuts that save you hours",
    seoTitle: "10 Canva Keyboard Shortcuts That Save You Hours",
    intro: "Little keyboard tricks you'll use in every single design.",
    category: "shortcuts",
    level: "Pro",
    minutes: 3,
    date: "2026-11-08",
    steps: [
      { title: "T, R, C and L", text: "Add text, a rectangle, a circle or a line without opening a menu." },
      { title: "Alt + drag", text: "Duplicate anything as you move it (Option + drag on a Mac)." },
      { title: "Cmd/Ctrl + G", text: "Group things together so they move as one." },
      { title: "Shift + Alt + T / L / B", text: "Align to the top, left or bottom of the page." },
      { title: "Cmd/Ctrl + Shift + K", text: "Change text to capitals in one go." },
      { title: "/ (slash)", text: "Open Magic Shortcuts to search for any action." },
    ],
    tip: "Hold Alt (Option) while resizing to scale from the center instead of the corner.",
  },
];

// A small tip shown at the top of /canva-101
export const TIP_OF_THE_WEEK = {
  title: "Match any color with the picker",
  text: "Click a color swatch, then the eyedropper, and click anywhere in your design (even a photo) to grab that exact shade.",
};

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug);
}

export function categoryOf(key: CategoryKey) {
  return CATEGORIES.find((c) => c.key === key)!;
}
