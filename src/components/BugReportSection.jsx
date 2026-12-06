import { useState, useRef } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import {
  Bug,
  CheckCircle2,
  ChevronDown,
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  Loader2,
  Paperclip,
  ExternalLink,
  Link as LinkIcon,
} from 'lucide-react';
import { LINKS } from '../data/content';
import { containsAbuseOrSpam } from '../lib/moderation';

const BUG_CATEGORIES = [
  'Audio cutoff or silence gap',
  "Extension didn't activate on Youutube Music",
  'Overlap / fade timing glitch',
  'Popup UI or settings issue',
  'Other bug',
];

const UNINSTALL_CATEGORIES = [
  "Didn't activate / didn't hear any crossfade",
  'Audio cutoff, glitch, or silence gap',
  'Missing a feature I wanted',
  'Slowed down tab or caused playback issues',
  'Switched away from Youutube Music',
  'Other reason',
];

export default function BugReportSection() {
  const isUninstall =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('uninstall') === '1';
  const categories = isUninstall ? UNINSTALL_CATEGORIES : BUG_CATEGORIES;

  const [state, handleFormspreeSubmit, resetFormspree] = useForm(LINKS.formspreeId);
  const [category, setCategory] = useState(categories[0]);
  const [setup, setSetup] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const [clientError, setClientError] = useState('');

  // Attachment states (screenshot or video)
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [manualLink, setManualLink] = useState('');

  const fileInputRef = useRef(null);

  function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  async function uploadFileToTmp(file) {
    if (!file) return;

    // Validate size (max 50 MB)
    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File is too large. Please select an image or video under 50 MB.');
      return;
    }

    // Validate format
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      setUploadError('Please select a valid image (PNG, JPG, WebP) or video (MP4, WebM, MOV).');
      return;
    }

    setUploadError('');
    setAttachmentFile(file);
    if (isImage) {
      try {
        setAttachmentPreview(URL.createObjectURL(file));
      } catch {
        setAttachmentPreview('');
      }
    } else {
      setAttachmentPreview('');
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      const res = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const json = await res.json();
      if (json?.data?.url) {
        // Direct download/view link
        const directUrl = json.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
        setAttachmentUrl(directUrl);
      } else {
        throw new Error('Upload returned an invalid response.');
      }
    } catch {
      setUploadError('Upload service busy. You can paste a direct link (Loom, Drive, Imgur) below.');
      setShowLinkInput(true);
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (file) {
      uploadFileToTmp(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadFileToTmp(file);
    }
  }

  function handleRemoveAttachment() {
    setAttachmentFile(null);
    setAttachmentPreview('');
    setAttachmentUrl('');
    setManualLink('');
    setUploadError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const effectiveAttachment = attachmentUrl || manualLink.trim();

  async function onSubmit(e) {
    setClientError('');

    const cleanEmail = email.trim();
    const cleanSetup = setup.trim();
    const cleanDetails = details.replace(/\s+/g, ' ').trim();

    // 1. Email validation (mandatory for normal bug reports; optional on uninstall exit survey)
    if (!isUninstall && !cleanEmail) {
      e.preventDefault();
      setClientError('Please enter your email address so we can reply to your bug report.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (cleanEmail && !emailRegex.test(cleanEmail)) {
      e.preventDefault();
      setClientError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }

    // 2. Details length validation
    if (cleanDetails.length < 10) {
      e.preventDefault();
      setClientError('Please describe what happened in at least 10 characters.');
      return;
    }

    // 3. Prevent submit while actively uploading file
    if (isUploading) {
      e.preventDefault();
      setClientError('Please wait for your screenshot/video to finish uploading before submitting.');
      return;
    }

    // 4. Moderation sanity check
    const violation =
      (cleanEmail && containsAbuseOrSpam(cleanEmail, { allowEmail: true })) ||
      containsAbuseOrSpam(cleanSetup) ||
      containsAbuseOrSpam(cleanDetails);
    if (violation) {
      e.preventDefault();
      setClientError(violation);
      return;
    }

    await handleFormspreeSubmit(e);
  }

  function handleReset() {
    setDetails('');
    setSetup('');
    setEmail('');
    setCategory(categories[0]);
    setClientError('');
    handleRemoveAttachment();
    setShowLinkInput(false);
    resetFormspree();
  }

  return (
    <section id="report" className="scroll-mt-28 py-16 md:py-20 bg-[#0b0b0b] border-y border-white/10 px-5">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <p className="font-mono text-[11px] font-bold tracking-[0.12em] uppercase text-[#ffd2d7] mb-2.5">
            {isUninstall ? 'Sorry to see you go' : 'Something broke?'}
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3">
            {isUninstall
              ? 'Why did you uninstall CrossFade?'
              : 'Report a bug or awkward transition.'}
          </h2>
          <p className="text-[#b3b3b3] text-base md:text-lg max-w-xl mx-auto">
            {isUninstall
              ? 'Quick 10-second feedback helps us fix bugs and reduce dead air for everyone. If you noticed silence or a glitch, tell us below.'
              : 'Youutube Music ships layout updates without warning. If crossfade glitches, skips a track, or refuses to kick in, send a quick report below.'}
          </p>
        </div>

        {isUninstall && !state.succeeded && (
          <div className="mb-6 bg-[#181818] border border-[#ffc862]/35 rounded-2xl px-5 py-4 text-xs sm:text-sm text-[#e5e5e5] flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong className="text-[#ffc862]">Quick tip:</strong> If CrossFade didn&apos;t start right after installing, reload your open <span className="font-mono text-white">music.youtube.com</span> tab once and hit play.
            </span>
            <a
              href={LINKS.cws}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-[#1ed760] hover:underline shrink-0"
            >
              Reinstall CrossFade →
            </a>
          </div>
        )}

        {state.succeeded ? (
          <div
            className="bg-[#181818] border border-[#1ed760]/40 rounded-2xl p-8 md:p-10 text-center"
            role="status"
          >
            <span className="w-12 h-12 rounded-full bg-[#1ed760]/15 text-[#1ed760] inline-flex items-center justify-center mb-4">
              <CheckCircle2 size={24} />
            </span>
            <h3 className="text-2xl font-extrabold text-white mb-2">Bug report sent!</h3>
            <p className="text-sm md:text-base text-[#b3b3b3] max-w-md mx-auto mb-6">
              Thanks for helping improve CrossFade. Your report has been delivered directly to Anmol’s inbox.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="px-6 py-3 rounded-full border border-white/30 hover:border-white text-white font-bold text-sm transition-transform hover:scale-105 cursor-pointer"
            >
              Submit Another Report
            </button>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="bg-[#181818] border border-white/15 rounded-2xl p-6 md:p-8"
            noValidate
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#ffd2d7]/15 text-[#ffd2d7] flex items-center justify-center">
                  <Bug size={18} />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {isUninstall ? 'Exit Feedback' : 'Quick Bug Report'}
                  </h3>
                  <p className="text-xs text-[#b3b3b3]">
                    Delivered straight to Anmol’s inbox. Zero tracking.
                  </p>
                </div>
              </div>
            </div>

            {/* Hidden fields for Formspree */}
            <input type="hidden" name="report_source" value={isUninstall ? 'uninstall_redirect' : 'website_form'} />
            <input type="hidden" name="screenshot_or_video" value={effectiveAttachment} />
            <input type="hidden" name="contact" value={email} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="bug-category" className="block text-xs font-bold text-white mb-1.5">
                  {isUninstall ? 'Main reason' : 'What broke?'}
                </label>
                <div className="relative">
                  <select
                    id="bug-category"
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-11 appearance-none bg-[#121212] border border-white/20 focus:border-[#ffd2d7] rounded-xl pl-3.5 pr-10 text-sm text-white outline-none cursor-pointer transition-colors"
                  >
                    {categories.map((item) => (
                      <option key={item} value={item} className="bg-[#121212] text-white">
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#b3b3b3]"
                  />
                </div>
                <ValidationError
                  prefix="Category"
                  field="category"
                  errors={state.errors}
                  className="mt-1 text-xs text-[#f15e6c]"
                />
              </div>

              <div>
                <label htmlFor="bug-setup" className="block text-xs font-bold text-white mb-1.5">
                  Browser & crossfade setting
                </label>
                <input
                  id="bug-setup"
                  name="setup"
                  type="text"
                  maxLength={64}
                  value={setup}
                  onChange={(e) => setSetup(e.target.value)}
                  placeholder="e.g. Chrome on Mac, 5s Equal Power"
                  className="w-full h-11 bg-[#121212] border border-white/20 focus:border-[#ffd2d7] rounded-xl px-3.5 text-sm text-white placeholder:text-[#727272] outline-none transition-colors"
                />
                <ValidationError
                  prefix="Setup"
                  field="setup"
                  errors={state.errors}
                  className="mt-1 text-xs text-[#f15e6c]"
                />
              </div>
            </div>

            {/* Email Field (Mandatory for bug report, optional on uninstall feedback) */}
            <div className="mb-4">
              <label htmlFor="bug-email" className="block text-xs font-bold text-white mb-1.5">
                Your email address{' '}
                {isUninstall ? (
                  <span className="text-[#b3b3b3] font-normal">(optional)</span>
                ) : (
                  <span className="text-[#ffd2d7]">*</span>
                )}
              </label>
              <input
                id="bug-email"
                name="email"
                type="email"
                required={!isUninstall}
                maxLength={96}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isUninstall
                    ? 'Optional — enter your email if you want us to reply when fixed'
                    : "alex@gmail.com (so we can reply when it's resolved)"
                }
                className="w-full h-11 bg-[#121212] border border-white/20 focus:border-[#ffd2d7] rounded-xl px-3.5 text-sm text-white placeholder:text-[#727272] outline-none transition-colors"
              />
              <ValidationError
                prefix="Email"
                field="email"
                errors={state.errors}
                className="mt-1 text-xs text-[#f15e6c]"
              />
            </div>

            {/* Details Field */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="bug-details" className="text-xs font-bold text-white">
                  What happened? <span className="text-[#ffd2d7]">*</span>
                </label>
                <span className="font-mono text-[11px] text-[#b3b3b3]">{details.length} / 600</span>
              </div>
              <textarea
                id="bug-details"
                name="details"
                rows={4}
                minLength={10}
                maxLength={600}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Tell us what track transition broke, whether shuffle/autoplay was on, or any console errors you noticed..."
                className="w-full bg-[#121212] border border-white/20 focus:border-[#ffd2d7] rounded-xl p-3.5 text-sm text-white placeholder:text-[#727272] outline-none resize-y transition-colors"
                required
              />
              <ValidationError
                prefix="Details"
                field="details"
                errors={state.errors}
                className="mt-1 text-xs text-[#f15e6c]"
              />
            </div>

            {/* Optional Screenshot or Video Attachment Field */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Paperclip size={14} className="text-[#ffd2d7]" />
                  Attach screenshot or video <span className="text-[#b3b3b3] font-normal">(optional)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowLinkInput(!showLinkInput)}
                  className="text-[11px] text-[#ffd2d7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <LinkIcon size={12} />
                  {showLinkInput ? 'Upload file instead' : 'Or paste link'}
                </button>
              </div>

              {showLinkInput ? (
                <div>
                  <input
                    type="url"
                    value={manualLink}
                    onChange={(e) => {
                      setManualLink(e.target.value);
                      if (attachmentFile) handleRemoveAttachment();
                    }}
                    placeholder="Paste link to Loom, Imgur, Google Drive, or YouTube clip..."
                    className="w-full h-11 bg-[#121212] border border-white/20 focus:border-[#ffd2d7] rounded-xl px-3.5 text-sm text-white placeholder:text-[#727272] outline-none transition-colors"
                  />
                  <p className="mt-1 text-[11px] text-[#b3b3b3]">
                    Ensure permissions are set to &quot;Anyone with the link can view&quot;.
                  </p>
                </div>
              ) : (
                <div>
                  <input
                    ref={fileInputRef}
                    id="bug-file"
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {!attachmentFile ? (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={`border border-dashed rounded-xl p-4 sm:p-5 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-[#ffd2d7] bg-[#ffd2d7]/10'
                          : 'border-white/20 hover:border-[#ffd2d7]/60 bg-[#121212]/60 hover:bg-[#121212]'
                      }`}
                    >
                      <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-white/[0.06] flex items-center justify-center text-[#ffd2d7]">
                        <Upload size={18} />
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-white mb-0.5">
                        Click or drag a screenshot or video here
                      </p>
                      <p className="text-[11px] text-[#b3b3b3]">
                        PNG, JPG, WebP, MP4, WebM (up to 50 MB)
                      </p>
                    </div>
                  ) : (
                    <div className="bg-[#121212] border border-white/25 rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 overflow-hidden">
                        {attachmentPreview ? (
                          <img
                            src={attachmentPreview}
                            alt="Screenshot preview"
                            className="w-12 h-12 object-cover rounded-lg border border-white/20 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#ffd2d7] shrink-0">
                            {attachmentFile.type.startsWith('video/') ? (
                              <VideoIcon size={22} />
                            ) : (
                              <ImageIcon size={22} />
                            )}
                          </div>
                        )}
                        <div className="overflow-hidden">
                          <p className="text-xs font-semibold text-white truncate max-w-[200px] sm:max-w-[320px]">
                            {attachmentFile.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                            <span className="text-[#b3b3b3]">
                              {formatFileSize(attachmentFile.size)}
                            </span>
                            {isUploading ? (
                              <span className="text-[#ffd2d7] inline-flex items-center gap-1 font-medium">
                                <Loader2 size={11} className="animate-spin" /> Uploading...
                              </span>
                            ) : attachmentUrl ? (
                              <a
                                href={attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1ed760] hover:underline inline-flex items-center gap-1 font-medium"
                              >
                                Ready to send <ExternalLink size={10} />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRemoveAttachment}
                        disabled={isUploading}
                        className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        title="Remove attachment"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}

                  {uploadError && (
                    <p className="mt-2 text-xs text-[#f15e6c]">{uploadError}</p>
                  )}
                </div>
              )}
            </div>

            {clientError && (
              <p className="mt-3 text-sm text-[#f15e6c]" role="alert">
                {clientError}
              </p>
            )}
            <ValidationError
              errors={state.errors}
              className="mt-3 text-sm text-[#f15e6c]"
            />

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#b3b3b3]">
                Sent directly without leaving this page.
              </p>
              <button
                type="submit"
                disabled={state.submitting || isUploading}
                className="px-7 py-3 rounded-full bg-[#ffd2d7] hover:bg-[#ffe5e8] disabled:opacity-60 disabled:cursor-not-allowed text-black font-bold text-sm transition-transform hover:scale-105 cursor-pointer"
              >
                {state.submitting
                  ? 'Sending...'
                  : isUploading
                  ? 'Uploading media...'
                  : isUninstall
                  ? 'Send Feedback'
                  : 'Submit Bug Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

