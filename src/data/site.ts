export const site = {
  name: 'Waleed Alghaithi',
  url: 'https://waleedalghaithi.vercel.app',
  description:
    "I'm Waleed, a CS student at UC San Diego. I do research on how large models behave (and misbehave), and I build things with other people.",
  email: 'waleedalghaithi13@gmail.com',
  github: 'https://github.com/waleedA13',
  linkedin: 'https://www.linkedin.com/in/waleedalghaithi/',
  shareImage: '/assets/profile.jpg',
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
