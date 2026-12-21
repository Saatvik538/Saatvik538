// The words and numbers that appear inside the generated graphics.
// Edit here, then run `npm run build` in this folder.

export const profile = {
  login: 'Saatvik538',
  // Repositories left out of the commit charts (this profile repository itself).
  skipRepos: ['Saatvik538/Saatvik538'],
};

// Names and one-line roles for repositories in the commit chart.
// A repository that is not listed here shows under its GitHub name.
export const repos = {
  'rat626/SensorBio-Activity_Fingerprint': { name: 'Vigil', role: 'iPhone app, wearable data feed' },
  'Saatvik538/AcousticTB': { name: 'AcousticTB', role: 'sole author' },
  'luvudeshi/ghostline': { name: 'Ghostline', role: 'privacy, tests, release docs' },
  'aman-singh14/Byte-me': { name: 'OmniGlasses', role: 'backend, Flutter app, firmware' },
  'Saatvik538/gaitway': { name: 'GaitWay' },
  'AyanBhardwaj1/Walk-Free': { name: 'Walk-Free', role: 'voice assistant' },
  'Saatvik538/AI-Video-Editing': { name: 'Takewise' },
  'Saatvik538/Storyboardgame': { name: 'HoloScript' },
};

// One card per project. A card ends in either up to three `stats`
// or one `note` ({ kind: 'award' | 'live', text }). `award: true` marks
// the top-right `meta` text as an award (star, award color).
export const projects = [
  {
    file: 'project-omniglasses',
    code: 'OMN',
    meta: 'HackTX · Meta HQ final',
    title: 'OmniGlasses',
    desc: 'Smart glasses with three ESP32 cameras, FPGA collision alerts for people approaching from behind, and an on-phone eye-strain model.',
    stats: [
      ['~95%', 'Rear detection'],
      ['98%', 'Blink / squint'],
      ['99%', 'Screen detection'],
    ],
    chips: ['Python', 'Flutter', 'FastAPI', 'YOLO', 'ESP32', 'FPGA'],
  },
  {
    file: 'project-acoustictb',
    code: 'ATB',
    meta: '1st place on Devpost hackathons',
    award: true,
    title: 'AcousticTB',
    desc: 'Tuberculosis screening from noisy cough audio: a CNN and XGBoost stack inside an Arduino screener in a 3D-printed case. Sole author, published on TechRxiv.',
    stats: [
      ['0.85', 'AUC-ROC'],
      ['80.4%', 'Specificity'],
      ['72.9%', 'Sensitivity'],
    ],
    chips: ['Python', 'TensorFlow', 'XGBoost', 'Arduino C++', '3D printing'],
  },
  {
    file: 'project-robot-arm',
    code: 'ARM',
    meta: 'Research project',
    title: 'Language-Controlled Robot Arm',
    desc: 'Plain-English control of a Rotrics DexArm. Gemini plans the steps and each plan is checked in a Three.js digital twin before the real arm moves.',
    stats: [
      ['88%', 'Pick & place'],
      ['50', 'Trials'],
      ['100%', 'Unsafe paths blocked'],
    ],
    chips: ['Python', 'Gemini API', 'Flask', 'OpenCV', 'Three.js'],
  },
  {
    file: 'project-vigil',
    code: 'VIG',
    meta: 'Hack the Waveform',
    title: 'Vigil',
    desc: 'Web and iPhone app that turns wearable heart-rate, step and sleep data into fatigue alerts for people and teams.',
    stats: [
      ['8', 'Participants'],
      ['39/45', 'Nights matched'],
      ['Web + iOS', 'Platforms'],
    ],
    chips: ['Swift', 'Python', 'Next.js', 'Sensor Bio API'],
  },
  {
    file: 'project-ghostline',
    code: 'GHO',
    meta: 'Codegeist 2026',
    title: 'Ghostline',
    desc: 'Atlassian Forge app that keeps a Jira work item out of Done until an after photo proves the fix.',
    note: { kind: 'live', text: 'In development' },
    chips: ['Atlassian Forge', 'Claude API', 'JavaScript'],
  },
  {
    file: 'project-gaitway',
    code: 'GWY',
    meta: 'HackTJ 13.0',
    title: 'GaitWay',
    desc: 'iPhone LiDAR gait analysis that runs its CoreML models on the phone.',
    note: { kind: 'award', text: '1st place at ATConnect' },
    chips: ['Swift', 'ARKit', 'CoreML'],
  },
  {
    file: 'project-rdd',
    code: 'RDD',
    meta: 'HackTJ 12.0',
    title: 'Respiratory Disease Detection',
    desc: 'Cough screening with an Arduino microphone and XGBoost, plus a webcam that aims the mic and flags facial droop.',
    note: { kind: 'award', text: 'Best Biomedical Hack' },
    chips: ['Python', 'XGBoost', 'OpenCV', 'dlib', 'Arduino'],
  },
  {
    file: 'project-takewise',
    code: 'TKW',
    meta: 'Web app',
    title: 'Takewise',
    desc: 'AI video editor in the browser: picks the best takes, cuts pauses and adds word-by-word captions.',
    note: { kind: 'live', text: 'Live demo online' },
    chips: ['Next.js', 'Python', 'Whisper'],
  },
];

// Two stack cards, three groups each.
export const stack = [
  {
    file: 'stack-1',
    groups: [
      ['Languages', ['Python', 'C++', 'Swift', 'TypeScript', 'JavaScript', 'Go', 'Java', 'C#', 'Dart', 'SQL']],
      ['ML and vision', ['PyTorch', 'TensorFlow', 'XGBoost', 'scikit-learn', 'CoreML', 'YOLO', 'OpenCV', 'dlib', 'librosa', 'CUDA']],
      ['LLM tooling', ['Gemini API', 'Claude API', 'TextGrad', 'Whisper']],
    ],
  },
  {
    file: 'stack-2',
    groups: [
      ['Robotics and embedded', ['ROS', 'Unity', 'pymavlink', 'AprilTags', 'ARKit', 'LiDAR', 'ESP32', 'Arduino', '3D printing']],
      ['Web and mobile', ['React', 'Next.js', 'Three.js', 'Flask', 'FastAPI', 'Express', 'SwiftUI', 'Flutter', 'Android', 'Atlassian Forge']],
      ['Data and deployment', ['SQLite', 'Supabase', 'Vercel', 'Git']],
    ],
  },
];
