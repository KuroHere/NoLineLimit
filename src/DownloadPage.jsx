import React, { useState } from "react";
import { motion } from "motion/react";

const RELEASE_BASE = "https://github.com/KuroHere/NoLineLimit/releases/latest/download";
const BUILD_CMD = "git clone https://github.com/KuroHere/NoLineLimit.git && cd NoLineLimit && cargo run --release";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }
};

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function WindowsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2 3.5 11 2.2v9H2v-7.7zm10-1.4L22 0.7v10.5H12V2.1zM2 12.8h9v9L2 20.5v-7.7zm10 0h10v10.5l-10-1.4v-9.1z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function LinuxIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" x2="20" y1="19" y2="19" />
    </svg>
  );
}

export default function DownloadPage({ t, releaseTag, onBack }) {
  const [copied, setCopied] = useState(false);

  const downloads = [
    {
      key: "win",
      label: t.dlWinLabel,
      meta: "NoLineLimit.exe · x64",
      href: `${RELEASE_BASE}/NoLineLimit.exe`,
      icon: <WindowsIcon />,
      primary: true
    },
    {
      key: "mac-arm",
      label: t.dlMacArmLabel,
      meta: "NoLineLimit-macos-arm64",
      href: `${RELEASE_BASE}/NoLineLimit-macos-arm64`,
      icon: <AppleIcon />,
      primary: true
    },
    {
      key: "mac-intel",
      label: t.dlMacIntelLabel,
      meta: "NoLineLimit-macos-x86_64",
      href: `${RELEASE_BASE}/NoLineLimit-macos-x86_64`,
      icon: <AppleIcon />,
      primary: false
    },
    {
      key: "linux",
      label: t.dlLinuxLabel,
      meta: "NoLineLimit-linux-x86_64",
      href: `${RELEASE_BASE}/NoLineLimit-linux-x86_64`,
      icon: <LinuxIcon />,
      primary: false
    }
  ];

  const steps = [
    { num: "01", title: t.dlStep1Title, desc: t.dlStep1Desc },
    { num: "02", title: t.dlStep2Title, desc: t.dlStep2Desc },
    { num: "03", title: t.dlStep3Title, desc: t.dlStep3Desc }
  ];

  function copyBuildCmd() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(BUILD_CMD).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }).catch(() => {});
    }
  }

  return (
    <motion.div className="dl-page" initial="hidden" animate="visible" variants={fadeUp}>
      <div className="dl-page-top">
        <button type="button" className="dl-back-btn" onClick={onBack}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>{t.dlBack}</span>
        </button>
        <a
          href="https://github.com/KuroHere/NoLineLimit/releases"
          target="_blank"
          rel="noopener"
          className="dl-all-link"
        >
          {t.dlAllReleases}
        </a>
      </div>

      <div className="dl-page-head">
        <p className="dl-eyebrow">{t.dlEyebrow}</p>
        <h1 className="dl-page-title">{t.dlPageTitle}</h1>
        <p className="dl-page-sub">{t.dlPageSub}</p>
      </div>

      <div className="dl-panels">
        <motion.section className="dl-panel glass" variants={fadeUp}>
          <div className="dl-panel-head">
            <h2>{t.dlBinTitle}</h2>
            <span className="dl-badge dl-badge-accent">
              {releaseTag ? `${t.dlLatestBadge} · ${releaseTag}` : t.dlLatestBadge}
            </span>
          </div>

          <ul className="dl-checklist">
            <li><CheckIcon /><span>{t.dlBinF1}</span></li>
            <li><CheckIcon /><span>{t.dlBinF2}</span></li>
            <li><CheckIcon /><span>{t.dlBinF3}</span></li>
          </ul>

          <div className="dl-btn-grid">
            {downloads.map((item) => (
              <motion.a
                key={item.key}
                href={item.href}
                download
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                className={`dl-os-btn${item.primary ? " dl-os-btn-primary" : " dl-os-btn-secondary"}`}
              >
                <span className="dl-os-btn-icon">{item.icon}</span>
                <span className="dl-os-btn-text">
                  <span className="dl-os-btn-label">{item.label}</span>
                  <span className="dl-os-btn-meta">{item.meta}</span>
                </span>
              </motion.a>
            ))}
          </div>
        </motion.section>

        <motion.section className="dl-panel glass" variants={fadeUp}>
          <div className="dl-panel-head">
            <h2>{t.dlSrcTitle}</h2>
            <span className="dl-badge">{t.dlSrcBadge}</span>
          </div>

          <ul className="dl-checklist">
            <li><CheckIcon /><span>{t.dlSrcF1}</span></li>
            <li><CheckIcon /><span>{t.dlSrcF2}</span></li>
            <li><CheckIcon /><span>{t.dlSrcF3}</span></li>
          </ul>

          <div className="dl-cmd-row">
            <div className="code-block dl-cmd-box">{BUILD_CMD}</div>
            <button type="button" className="btn btn-glass dl-copy-btn" onClick={copyBuildCmd}>
              {copied ? t.dlCopied : t.dlCopy}
            </button>
          </div>

          <div className="dl-src-actions">
            <motion.a
              whileHover={{ y: -1, scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              href="https://github.com/KuroHere/NoLineLimit"
              target="_blank"
              rel="noopener"
              className="dl-os-btn dl-os-btn-outline"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>{t.ctaGithub}</span>
            </motion.a>
          </div>
        </motion.section>

        <motion.section className="dl-panel glass" variants={fadeUp}>
          <div className="dl-panel-head">
            <h2>{t.dlGuideTitle}</h2>
          </div>

          <div className="dl-steps-grid">
            {steps.map((step) => (
              <div key={step.num} className="dl-step-card">
                <span className="dl-step-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
