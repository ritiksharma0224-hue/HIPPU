import './styles/main.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SceneManager } from './three/sceneManager.js';
import { musicBox } from './audio/musicBox.js';

gsap.registerPlugin(ScrollTrigger);

// Target Moment: November 29, 2026 at 12:00:00 AM (local time)
const TARGET_BIRTHDAY = new Date(2026, 10, 29, 0, 0, 0, 0);

// DOM References
const body = document.body;
const canvas = document.getElementById('bg-canvas');
const lockScreen = document.getElementById('lock-screen');
const mainExperience = document.getElementById('main-experience');
const unlockBtn = document.getElementById('unlock-btn');
const unlockBtnText = document.getElementById('unlock-btn-text');
const previewNote = document.getElementById('preview-note');
const midnightReadyMsg = document.getElementById('midnight-ready-msg');
const tapHint = document.getElementById('tap-hint');

const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMins = document.getElementById('cd-mins');
const cdSecs = document.getElementById('cd-secs');

const musicToggle = document.getElementById('music-toggle');
const musicLabel = musicToggle.querySelector('.music-label');

const blowCandlesBtn = document.getElementById('blow-candles-btn');
const relightBtn = document.getElementById('relight-btn');
const foreverModal = document.getElementById('forever-modal');
const closeForeverBtn = document.getElementById('close-forever-btn');

// Lock body scroll initially on Section 1
body.classList.add('locked');

// Initialize 3D Scene
const sceneManager = new SceneManager(canvas, () => {
  musicBox.playSparkleBurst();
});

// =========================================================================
// 1. LIVE MIDNIGHT COUNTDOWN & UNLOCK FLOW
// =========================================================================
let unlocked = false;
let autoMidnightTriggered = false;

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function updateCountdown() {
  const now = new Date();
  const diff = TARGET_BIRTHDAY.getTime() - now.getTime();

  if (diff <= 0) {
    cdDays.textContent = '00';
    cdHours.textContent = '00';
    cdMins.textContent = '00';
    cdSecs.textContent = '00';
    midnightReadyMsg.classList.remove('hidden');
    unlockBtnText.textContent = 'Enter Your 18th Birthday ✨';
    previewNote.textContent = 'Happy 18th Birthday! Tap to open your surprise 💖';

    if (!unlocked && !autoMidnightTriggered) {
      autoMidnightTriggered = true;
      // Gentle auto-unlock celebration right at 12:00 AM!
      window.setTimeout(() => {
        if (!unlocked) unlockExperience();
      }, 900);
    }
    return;
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  cdDays.textContent = pad2(days);
  cdHours.textContent = pad2(hours);
  cdMins.textContent = pad2(mins);
  cdSecs.textContent = pad2(secs);
}

updateCountdown();
const countdownTimer = window.setInterval(updateCountdown, 1000);

function unlockExperience() {
  if (unlocked) return;
  unlocked = true;
  clearInterval(countdownTimer);

  // Start romantic ambient music softly on first user interaction
  if (!musicBox.isPlaying) {
    musicBox.start();
    musicToggle.classList.add('playing');
    musicToggle.setAttribute('aria-pressed', 'true');
    musicLabel.textContent = 'Playing ✨';
  }
  musicBox.playSparkleBurst();

  // Trigger 3D sky night->golden-hour transition & celebration petal explosion
  sceneManager.triggerUnlockCelebration();

  // Transition DOM lock screen -> scrollable main story
  lockScreen.classList.add('unlocked');
  body.classList.remove('locked');
  mainExperience.classList.remove('is-locked');
  mainExperience.setAttribute('aria-hidden', 'false');

  window.setTimeout(() => {
    lockScreen.style.display = 'none';
    initStoryAnimations();
    tapHint.classList.add('visible');
    window.setTimeout(() => tapHint.classList.remove('visible'), 7000);
  }, 850);
}

unlockBtn.addEventListener('click', unlockExperience);

// =========================================================================
// 2. MUSIC PLAYER TOGGLE
// =========================================================================
musicToggle.addEventListener('click', () => {
  const playing = musicBox.toggle();
  musicToggle.classList.toggle('playing', playing);
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicLabel.textContent = playing ? 'Playing ✨' : 'Play Melody ✨';
});

// =========================================================================
// 3. CUTE NICKNAME BADGES & FLOATING EMOJI BURSTS
// =========================================================================
function spawnDomEmojiBurst(clientX, clientY, emojis) {
  emojis.forEach((emoji, idx) => {
    const el = document.createElement('span');
    el.className = 'floating-emoji-burst';
    el.textContent = emoji;
    el.style.left = `${clientX}px`;
    el.style.top = `${clientY}px`;
    document.body.appendChild(el);

    const angle = (idx / emojis.length) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 55 + Math.random() * 65;

    gsap.fromTo(
      el,
      { x: 0, y: 0, scale: 0.4, opacity: 1 },
      {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 35,
        scale: 1.25,
        opacity: 0,
        duration: 1.15 + Math.random() * 0.35,
        ease: 'power2.out',
        onComplete: () => el.remove(),
      }
    );
  });
}

document.querySelectorAll('.nickname-badge').forEach((badge) => {
  badge.addEventListener('click', (e) => {
    const rect = badge.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;

    const isHippu = badge.dataset.burst === 'hippu';
    const emojis = isHippu
      ? ['🦛', '💖', '🌸', '✨', '💕', '🌻']
      : ['☄️', '✨', '💫', '🌹', '❤️', '🌟'];

    spawnDomEmojiBurst(cx, cy, emojis);
    musicBox.playSparkleBurst();

    gsap.fromTo(
      badge,
      { scale: 1.16 },
      { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' }
    );
  });
});

// =========================================================================
// 4. INTERACTIVE FLOWER GARDEN CARDS
// =========================================================================
document.querySelectorAll('.flower-card').forEach((card) => {
  const triggerBloom = (e) => {
    const type = card.dataset.flowerType;
    sceneManager.bloomByType(type);
    musicBox.playSparkleBurst();

    const rect = card.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;
    const iconMap = {
      sunflower: ['🌻', '✨', '💛', '☀️'],
      rose: ['🌹', '❤️', '💖', '✨'],
      tulip: ['🌷', '💕', '🌸', '✨'],
    };
    spawnDomEmojiBurst(cx, cy, iconMap[type] || ['🌸', '✨']);

    gsap.fromTo(
      card,
      { scale: 1.04 },
      { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' }
    );
  };

  card.addEventListener('click', triggerBloom);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerBloom(e);
    }
  });
});

// =========================================================================
// 5. GSAP SCROLL CHOREOGRAPHY & LETTER FADE-IN
// =========================================================================
function initStoryAnimations() {
  ScrollTrigger.refresh();

  // Hero entrance
  gsap.from('.hero-content > *', {
    y: 28,
    opacity: 0,
    duration: 0.9,
    stagger: 0.14,
    ease: 'power3.out',
  });

  // Flower cards staggered entrance
  gsap.from('.flower-card', {
    scrollTrigger: {
      trigger: '#garden',
      start: 'top 72%',
      once: true,
    },
    y: 36,
    opacity: 0,
    duration: 0.85,
    stagger: 0.16,
    ease: 'power3.out',
  });

  // Line-by-line fade-in is triggered once the 3-question gate is completed!

  // Sync 3D camera stage & progress dots with active section
  const dots = document.querySelectorAll('.section-dots .dot');
  const sections = document.querySelectorAll('.story-section[data-scene-stage]');

  sections.forEach((sec) => {
    const stage = sec.dataset.sceneStage;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 52%',
      end: 'bottom 48%',
      onEnter: () => activateStage(stage, dots),
      onEnterBack: () => activateStage(stage, dots),
    });
  });
}

// =========================================================================
// 5B. INTERACTIVE 3-QUESTION LOVE GATE -> CONFESSION LETTER REVEAL
// =========================================================================
const QUIZ_QUESTIONS = [
  {
    emoji: '🥺💖',
    question: 'Do you love me?',
    yesText: 'Yes 💖',
    noText: 'No 🙈',
    initialTease: 'Choose carefully, my Hippu 🙈✨',
  },
  {
    emoji: '🥰🌸',
    question: 'Are you happy with me?',
    yesText: 'Yes, so happy! 🥰',
    noText: 'No 🙄',
    initialTease: 'Be super honest with me 💫',
  },
  {
    emoji: '💍✨',
    question: 'Will you be with me like this always?',
    yesText: 'Yes, forever! ❤️',
    noText: 'No 😜',
    initialTease: 'Last question before your confession letter 💌',
  },
];

const NO_TEASE_MESSAGES = [
  'Oops! That button is shy, try tapping it again 😂',
  'Nice try Ulkapind! You cannot escape my love ☄️🙈',
  'Haha! No more "No" left for you—only YES now 😘💖',
];

const loveQuizCard = document.getElementById('love-quiz-card');
const quizProgress = document.getElementById('quiz-progress');
const quizEmoji = document.getElementById('quiz-emoji');
const quizQuestionEl = document.getElementById('quiz-question');
const quizTease = document.getElementById('quiz-tease');
const quizArena = document.getElementById('quiz-arena');
const quizYesBtn = document.getElementById('quiz-yes-btn');
const quizNoBtn = document.getElementById('quiz-no-btn');
const confessionIntroPop = document.getElementById('confession-intro-pop');
const letterWrapper = document.getElementById('letter-wrapper');

let currentQuizIndex = 0;
let noTapCount = 0;
let quizCompleted = false;

function renderQuizStep(index) {
  const q = QUIZ_QUESTIONS[index];
  noTapCount = 0;

  quizProgress.textContent = `Question ${index + 1} of ${QUIZ_QUESTIONS.length} • Answer from your heart 💖`;
  quizEmoji.textContent = q.emoji;
  quizQuestionEl.textContent = q.question;
  quizTease.textContent = q.initialTease;
  quizYesBtn.textContent = q.yesText;
  quizNoBtn.textContent = q.noText;

  // Reset No button back into normal centered flex flow beside Yes
  quizNoBtn.classList.remove('hidden', 'is-dodging');
  quizNoBtn.style.left = '';
  quizNoBtn.style.top = '';
  gsap.set(quizNoBtn, { clearProps: 'transform,opacity,scale' });
  gsap.set(quizYesBtn, { scale: 1 });

  gsap.fromTo(
    [quizEmoji, quizQuestionEl, quizTease],
    { y: 14, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out' }
  );
}

function moveNoButtonRandomly() {
  const arenaRect = quizArena.getBoundingClientRect();
  const btnRect = quizNoBtn.getBoundingClientRect();
  const yesRect = quizYesBtn.getBoundingClientRect();

  // Switch to absolute positioning inside the bounded arena
  if (!quizNoBtn.classList.contains('is-dodging')) {
    const startLeft = btnRect.left - arenaRect.left;
    const startTop = btnRect.top - arenaRect.top;
    quizNoBtn.classList.add('is-dodging');
    quizNoBtn.style.left = `${startLeft}px`;
    quizNoBtn.style.top = `${startTop}px`;
  }

  const padding = 10;
  const maxLeft = Math.max(padding, arenaRect.width - btnRect.width - padding);
  const maxTop = Math.max(padding, arenaRect.height - btnRect.height - padding);

  // Pick a spot inside the arena that avoids overlapping the Yes button
  let targetLeft = padding;
  let targetTop = padding;
  const yesRelLeft = yesRect.left - arenaRect.left;
  const yesRelTop = yesRect.top - arenaRect.top;

  for (let attempt = 0; attempt < 18; attempt++) {
    const candX = padding + Math.random() * (maxLeft - padding);
    const candY = padding + Math.random() * (maxTop - padding);
    const overlapsYes =
      candX < yesRelLeft + yesRect.width + 10 &&
      candX + btnRect.width + 10 > yesRelLeft &&
      candY < yesRelTop + yesRect.height + 10 &&
      candY + btnRect.height + 10 > yesRelTop;

    targetLeft = candX;
    targetTop = candY;
    if (!overlapsYes) break;
  }

  gsap.to(quizNoBtn, {
    left: targetLeft,
    top: targetTop,
    duration: 0.32,
    ease: 'back.out(1.7)',
  });
}

quizNoBtn.addEventListener('click', (e) => {
  noTapCount += 1;

  const rect = quizNoBtn.getBoundingClientRect();
  const cx = e.clientX || rect.left + rect.width / 2;
  const cy = e.clientY || rect.top + rect.height / 2;

  if (noTapCount < 3) {
    quizTease.textContent = NO_TEASE_MESSAGES[noTapCount - 1];
    spawnDomEmojiBurst(cx, cy, ['🙈', '😜', '✨']);
    moveNoButtonRandomly();

    // Make Yes slightly bigger & more tempting
    gsap.to(quizYesBtn, {
      scale: 1 + noTapCount * 0.09,
      duration: 0.35,
      ease: 'back.out(1.8)',
    });
  } else {
    // 3rd tap: No disappears completely, only Yes remains!
    quizTease.textContent = NO_TEASE_MESSAGES[2];
    spawnDomEmojiBurst(cx, cy, ['💨', '💖', '✨', '😂']);
    musicBox.playSparkleBurst();

    gsap.to(quizNoBtn, {
      scale: 0,
      opacity: 0,
      duration: 0.35,
      ease: 'back.in(2)',
      onComplete: () => {
        quizNoBtn.classList.add('hidden');
        gsap.to(quizYesBtn, {
          scale: 1.12,
          duration: 0.45,
          ease: 'elastic.out(1, 0.5)',
        });
      },
    });
  }
});

quizYesBtn.addEventListener('click', (e) => {
  if (quizCompleted) return;
  const rect = quizYesBtn.getBoundingClientRect();
  const cx = e.clientX || rect.left + rect.width / 2;
  const cy = e.clientY || rect.top + rect.height / 2;

  spawnDomEmojiBurst(cx, cy, ['💖', '✨', '🌻', '🌹', '🌷']);
  musicBox.playSparkleBurst();

  if (currentQuizIndex < QUIZ_QUESTIONS.length - 1) {
    currentQuizIndex += 1;
    gsap.to(loveQuizCard, {
      scale: 0.97,
      duration: 0.18,
      yoyo: true,
      repeat: 1,
      ease: 'power2.inOut',
      onComplete: () => renderQuizStep(currentQuizIndex),
    });
  } else {
    // All 3 questions answered -> Pop up "Here's my confession..." -> Reveal Letter!
    quizCompleted = true;
    sceneManager.bloomByType('rose');
    sceneManager.bloomByType('tulip');

    gsap.to(loveQuizCard, {
      scale: 0.92,
      opacity: 0,
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => {
        loveQuizCard.classList.add('hidden');
        confessionIntroPop.classList.remove('hidden');

        gsap.fromTo(
          confessionIntroPop,
          { scale: 0.78, y: 24, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'back.out(1.8)',
          }
        );

        // Smoothly transition from "Here's my confession..." pop-up to the Love Letter
        window.setTimeout(() => {
          gsap.to(confessionIntroPop, {
            scale: 1.04,
            opacity: 0,
            y: -14,
            duration: 0.45,
            ease: 'power2.in',
            onComplete: () => {
              confessionIntroPop.classList.add('hidden');
              letterWrapper.classList.remove('hidden');

              gsap.fromTo(
                letterWrapper,
                { scale: 0.92, y: 28, opacity: 0 },
                {
                  scale: 1,
                  y: 0,
                  opacity: 1,
                  duration: 0.75,
                  ease: 'power3.out',
                }
              );

              gsap.to('.letter-line', {
                y: 0,
                opacity: 1,
                duration: 0.9,
                stagger: 0.36,
                delay: 0.2,
                ease: 'power2.out',
              });

              ScrollTrigger.refresh();
            },
          });
        }, 1750);
      },
    });
  }
});

renderQuizStep(0);

function activateStage(stage, dots) {
  sceneManager.setStage(stage);
  dots.forEach((dot) => {
    dot.classList.toggle('active', dot.dataset.section === stage);
  });
}

// =========================================================================
// 6. MAKE A WISH FINALE (BLOW CANDLES & REVEAL POPUP)
// =========================================================================
blowCandlesBtn.addEventListener('click', () => {
  sceneManager.blowOutCandles();
  musicBox.playSparkleBurst();

  blowCandlesBtn.classList.add('hidden');
  relightBtn.classList.remove('hidden');

  window.setTimeout(() => {
    foreverModal.classList.add('open');
    foreverModal.setAttribute('aria-hidden', 'false');
  }, 1150);
});

relightBtn.addEventListener('click', () => {
  sceneManager.relightCandles();
  relightBtn.classList.add('hidden');
  blowCandlesBtn.classList.remove('hidden');
});

closeForeverBtn.addEventListener('click', () => {
  foreverModal.classList.remove('open');
  foreverModal.setAttribute('aria-hidden', 'true');
});

foreverModal.addEventListener('click', (e) => {
  if (e.target === foreverModal) {
    foreverModal.classList.remove('open');
    foreverModal.setAttribute('aria-hidden', 'true');
  }
});
