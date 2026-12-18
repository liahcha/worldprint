import { useState } from 'react';
import { Cloud, CloudUpload, Copy, Database, Download, LogIn, LogOut, RotateCcw, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { APP_VERSION } from '../data/catalog';
import {
  GAS_SCRIPT_TEMPLATE,
  buildJourneysCsv,
  exportWorkspaceJson,
  parseJourneysFromCsv,
  triggerDownload,
} from '../lib/csvBackup';
import { isFirebaseConfigured, signInWithGoogleCloud, signOutCloud } from '../lib/firebase';
import { migrateLocalToCloud } from '../lib/repository';
import type { BackendStatusInfo } from '../lib/repository/types';
import type { JourneyRecord, TravelWorkspaceState, WorkspaceSlot } from '../types/travel';

const GAS_URL_KEY = 'worldprint_gas_url_v1';

interface DbSyncModalProps {
  open: boolean;
  workspace: TravelWorkspaceState;
  workspaceSlot: WorkspaceSlot;
  cloudUser: User | null;
  backendStatus: BackendStatusInfo;
  onClose: () => void;
  onImportWorkspace: (next: TravelWorkspaceState) => void;
  onImportJourneys: (journeys: JourneyRecord[]) => void;
  onResetToSeed: () => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error' | 'living') => void;
}

export function DbSyncModal({
  open,
  workspace,
  workspaceSlot,
  cloudUser,
  backendStatus,
  onClose,
  onImportWorkspace,
  onImportJourneys,
  onResetToSeed,
  onToast,
}: DbSyncModalProps) {
  const [gasUrl, setGasUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(GAS_URL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    try {
      setBusy(true);
      await signInWithGoogleCloud();
      onToast('Firebase Google 계정에 로그인되었습니다!', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : '로그인에 실패했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setBusy(true);
      await signOutCloud();
      onToast('클라우드 로그아웃 완료 (로컬 모드로 전환됨)');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadLocalToCloud = async () => {
    if (!cloudUser) return;
    try {
      setBusy(true);
      await migrateLocalToCloud(cloudUser, workspace, workspaceSlot);
      onToast(`현재 데이터(${workspace.journeys.length}개 여정)를 Firebase Cloud DB에 업로드했습니다!`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : '클라우드 업로드에 실패했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildJourneysCsv(workspace.journeys, workspace.lastUpdated);
    triggerDownload(
      csv,
      `Trip_Journeys_${APP_VERSION}_${workspace.lastUpdated}.csv`,
      'text/csv;charset=utf-8;',
    );
    onToast('통합 여정 CSV가 다운로드되었습니다.', 'success');
  };

  const handleImportCsv = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseJourneysFromCsv(String(ev.target?.result || ''), workspace.lastUpdated);
      if (!parsed.length) {
        onToast('유효한 CSV 데이터가 아닙니다.', 'error');
        return;
      }
      onImportJourneys(parsed);
      onToast(`CSV에서 ${parsed.length}개 여정을 불러왔습니다.`, 'success');
      onClose();
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '')) as Partial<TravelWorkspaceState>;
        if (!Array.isArray(parsed.journeys)) throw new Error('Invalid');
        onImportWorkspace({
          ...workspace,
          ...parsed,
          profile: { ...workspace.profile, ...(parsed.profile || {}) },
          journeys: parsed.journeys,
          manualChecks: parsed.manualChecks || workspace.manualChecks,
          livingPlaces: parsed.livingPlaces || workspace.livingPlaces,
          customCities: parsed.customCities || workspace.customCities,
        });
        onToast(`JSON 백업(${parsed.journeys.length}개 여정) 복원 완료!`, 'success');
        onClose();
      } catch {
        onToast('JSON 형식이 올바르지 않습니다.', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleCopyGas = async () => {
    try {
      await navigator.clipboard.writeText(GAS_SCRIPT_TEMPLATE);
      onToast('Google Apps Script 코드가 복사되었습니다.', 'success');
    } catch {
      onToast('클립보드 복사에 실패했습니다.', 'error');
    }
  };

  const handleSaveGasUrl = () => {
    try {
      localStorage.setItem(GAS_URL_KEY, gasUrl.trim());
    } catch {
      // ignore
    }
    onToast('Apps Script URL이 저장되었습니다.', 'success');
  };

  const handleGasPush = async () => {
    if (!gasUrl.trim().startsWith('https://')) {
      onToast('유효한 https:// Apps Script URL을 입력해 주세요.', 'error');
      return;
    }
    try {
      setBusy(true);
      await fetch(gasUrl.trim(), {
        method: 'POST',
        body: JSON.stringify({ journeys: workspace.journeys }),
      });
      onToast('구글 시트로 통합 여정을 전송했습니다.', 'success');
    } catch {
      onToast('구글 시트 전송 중 오류가 발생했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-[#E8E5DE] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between bg-[#FAF9F6]">
          <div>
            <h3 className="text-base font-extrabold text-[#141C21]">DB · 클라우드 &amp; 백업 동기화 센터</h3>
            <p className="text-[11px] text-[#606F78] mt-0.5">
              로컬 IndexedDB 즉시 저장 + Firebase Spark 무료 클라우드 DB &amp; CSV/JSON 백업 지원
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#EFECE6] text-[#606F78]"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* 1. Active Storage Status */}
          <div
            className={`p-4 rounded-2xl border space-y-2.5 ${
              backendStatus.isCloudConnected
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-[#E6F4F6] border-[#0D6E7A]/20'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {backendStatus.isCloudConnected ? (
                  <Cloud className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Database className="w-5 h-5 text-[#0D6E7A] shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-extrabold text-[#141C21]">{backendStatus.label}</p>
                  <p className="text-[#3C5C63] mt-0.5 leading-relaxed">{backendStatus.detail}</p>
                </div>
              </div>
            </div>

            {isFirebaseConfigured ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {cloudUser ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleUploadLocalToCloud}
                      className="px-3.5 py-2 rounded-xl bg-[#0D6E7A] hover:bg-[#09525B] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CloudUpload className="w-4 h-4" />
                      <span>현재 데이터 클라우드에 저장</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="px-3 py-2 rounded-xl bg-white border border-[#DCD8CF] text-[#43525B] font-bold inline-flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>로그아웃</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleSignIn}
                    className="px-4 py-2 rounded-xl bg-[#141C21] hover:bg-[#0D6E7A] text-white font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Google 로그인으로 클라우드 DB 연결</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-white/85 border border-[#0D6E7A]/15 text-[11px] text-[#38464E] space-y-1">
                <p className="font-extrabold text-[#09525B]">
                  ✨ 무료 클라우드 DB 확장 준비 완료 (Firebase Spark 1순위 · Supabase SQL 대안 포함)
                </p>
                <p>
                  비활성 일시중지가 없는 <strong>Firebase Spark 무료 플랜($0/월)</strong> 프로젝트의 키 6개를{' '}
                  <code className="px-1 py-0.5 rounded bg-[#F4F2ED]">.env.local</code> 또는 GitHub Secrets에
                  넣으면 즉시 멀티유저 로그인·실시간 동기화가 활성화됩니다. (가이드:{' '}
                  <code className="px-1 py-0.5 rounded bg-[#F4F2ED]">docs/DATABASE_ARCHITECTURE.md</code>)
                </p>
              </div>
            )}
          </div>

          {/* 2. JSON & CSV Backup / Restore */}
          <div className="p-4 rounded-2xl border border-[#E8E5DE] space-y-3">
            <h4 className="font-extrabold text-sm text-[#141C21]">
              1. JSON 전체 백업 · 통합 여정 CSV (구글 시트 호환)
            </h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  exportWorkspaceJson(workspace);
                  onToast('전체 백업 JSON이 저장되었습니다.', 'success');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#141C21] hover:bg-[#0D6E7A] text-white font-bold inline-flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON 전체 백업</span>
              </button>
              <label className="px-3.5 py-2 rounded-xl border border-[#DCD8CF] hover:bg-[#F8F7F4] text-[#43525B] font-bold cursor-pointer inline-flex items-center gap-1.5 transition">
                <Upload className="w-3.5 h-3.5" />
                <span>JSON 복원</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportJson(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl bg-[#0D6E7A] hover:bg-[#09525B] text-white font-bold transition"
              >
                CSV 내보내기
              </button>
              <label className="px-3.5 py-2 rounded-xl bg-[#F5F3EE] hover:bg-[#EAE6DD] text-[#141C21] font-bold cursor-pointer transition">
                CSV 불러오기
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    handleImportCsv(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* 3. Legacy Google Sheets Apps Script Sync */}
          <div className="p-4 rounded-2xl border border-[#E8E5DE] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-sm text-[#141C21]">
                2. 구글 시트 (Trip_Journeys) 연동 옵션
              </h4>
              <button
                type="button"
                onClick={handleCopyGas}
                className="px-2.5 py-1 rounded-lg bg-[#FFF0EC] text-[#C9462C] font-bold hover:bg-[#FFE2DA] inline-flex items-center gap-1 transition"
              >
                <Copy className="w-3 h-3" />
                <span>Apps Script 복사</span>
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3 py-2 border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
              />
              <button
                type="button"
                onClick={handleSaveGasUrl}
                className="px-3.5 py-2 rounded-xl bg-[#141C21] text-white font-bold hover:bg-[#2F3D46] transition"
              >
                저장
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleGasPush}
                className="px-3.5 py-2 rounded-xl bg-[#FFF0EC] text-[#C9462C] font-bold hover:bg-[#FFE2DA] transition"
              >
                시트로 내보내기
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetToSeed();
                  onClose();
                }}
                className="ml-auto px-3 py-2 rounded-xl text-[#7D8C95] hover:text-rose-600 font-semibold inline-flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {workspaceSlot === 'personal' ? '최초 59개 여정으로 복원' : '빈 여권 초기화'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
