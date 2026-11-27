import React, { useState, useEffect } from 'react';
import { 
  X, 
  Smartphone, 
  Download, 
  Github, 
  CheckCircle2, 
  Terminal, 
  ShieldCheck, 
  Layers,
  ArrowRight,
  ExternalLink
} from 'lucide-react';

interface AndroidAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleAndroidView: () => void;
}

export const AndroidAppModal: React.FC<AndroidAppModalProps> = ({
  isOpen,
  onClose,
  onToggleAndroidView,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [installedStatus, setInstalledStatus] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalledStatus(true);
        setDeferredPrompt(null);
      }
    } else {
      alert('To install on Android: Open browser menu (⋮) and tap "Install app" or "Add to Home screen".');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-[#0A3D2E] text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#10B981] flex items-center justify-center text-white">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Diaspora Mall Android Native App & GitHub CI/CD
              </h3>
              <p className="text-[11px] text-emerald-300">
                Complete Flutter codebase, Android Manifest, and GitHub Actions workflow
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-emerald-200 hover:text-white rounded-lg hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
          {/* Quick Action Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Action 1: Install PWA Now */}
            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-900/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#0A3D2E] font-bold text-sm mb-1">
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>Instant Install (Android PWA)</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed mb-3">
                  Installs Diaspora Mall directly onto your Android device home screen with native standalone fullscreen support, app icon, and offline caching.
                </p>
              </div>

              <button
                onClick={handleInstallPWA}
                className="w-full py-2.5 px-3 bg-[#0A3D2E] hover:bg-[#104C3B] text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{installedStatus ? 'Installed!' : 'Install on Android Phone'}</span>
              </button>
            </div>

            {/* Action 2: Launch In-App Android Simulator */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm mb-1">
                  <Smartphone className="w-4 h-4 text-emerald-700" />
                  <span>Test in Android Frame</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed mb-3">
                  Experience the interface inside an interactive Pixel 8 / Galaxy S24 frame with Android status bar, gesture bar, and back button navigation.
                </p>
              </div>

              <button
                onClick={() => {
                  onToggleAndroidView();
                  onClose();
                }}
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Launch Android Phone Frame</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* GitHub CI/CD & Flutter Codebase Documentation */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Github className="w-4 h-4 text-slate-800" />
                <span>GitHub Actions Android Deployment Workflow</span>
              </h4>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-sm">
                Production Ready
              </span>
            </div>

            <p className="text-slate-600 leading-relaxed text-xs">
              This repository contains full native build configurations in 
              <code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-mono text-[11px] mx-1">
                .github/workflows/android-build.yml
              </code> 
              and the Flutter Android source tree in 
              <code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-mono text-[11px] mx-1">
                /android_flutter
              </code>.
            </p>

            {/* Terminal Command Snippet */}
            <div className="bg-slate-950 text-slate-200 p-3.5 rounded-xl font-mono text-[11px] space-y-1.5 shadow-inner">
              <div className="flex items-center justify-between text-slate-400 text-[10px] pb-1 border-b border-slate-800">
                <span>BUILD COMMAND (FLUTTER / ANDROID GRADLE)</span>
                <span>BASH</span>
              </div>
              <p className="text-emerald-400"># 1. Clone repo & navigate to Flutter folder</p>
              <p className="text-slate-300">cd android_flutter</p>
              <p className="text-emerald-400"># 2. Get dependencies & build release APK</p>
              <p className="text-slate-300">flutter pub get</p>
              <p className="text-slate-300">flutter build apk --release --split-per-abi</p>
              <p className="text-slate-400"># Output: build/app/outputs/flutter-apk/app-release.apk</p>
            </div>

            {/* Included Android Artifacts Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">1. Flutter Source</span>
                <span className="font-semibold text-slate-800 text-xs">/android_flutter/lib/main.dart</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">2. Android Manifest</span>
                <span className="font-semibold text-slate-800 text-xs">AndroidManifest.xml</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">3. GitHub Actions</span>
                <span className="font-semibold text-slate-800 text-xs">android-build.yml</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
