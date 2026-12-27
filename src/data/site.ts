export const site = {
  name: 'Waleed Alghaithi',
  url: 'https://waleedalghaithi.vercel.app',
  description:
    "I'm Waleed, a CS student at UC San Diego. I do research on how large models behave (and misbehave), and I build things with other people.",
  email: 'waleedalghaithi13@gmail.com',
  github: 'https://github.com/waleedA13',
  linkedin: 'https://www.linkedin.com/in/waleedalghaithi/',
  /** The picture LinkedIn and others show with a link. They keep old ones, so give a new picture a new file name. */
  shareImage: { src: '/assets/share.png', width: 1200, height: 630, alt: "Waleed Alghaithi's site: a cat on a cat tree in front of a pixel Bay Bridge at night, with the words I like figuring out why models get things wrong." },
};

export type NavKey = 'projects' | 'work' | 'toolbox' | 'about' | 'resume' | 'cv';

export const navLinks: { key: NavKey; label: string; href: string }[] = [
  // The first two lead to their buttons on the first screen. The rest follow the order of the page.
  { key: 'resume', label: 'Resume', href: '/#resume' },
  { key: 'cv', label: 'CV', href: '/#cv' },
  { key: 'about', label: 'About', href: '/#about' },
  { key: 'projects', label: 'Projects', href: '/#projects' },
  { key: 'work', label: 'Work', href: '/#experience' },
  { key: 'toolbox', label: 'Toolbox', href: '/#skills' },
];

export const quickFacts = [
  { value: '3x', label: 'hackathon winner' },
  { value: '6,144', label: 'MoE experts traced' },
  { value: '<1s', label: 'to classify weather by radar' },
];
