import { useEffect, useState } from 'react';
import { Sparkles, UserCheck, X } from 'lucide-react';
import type { TravelerProfile, WorkspaceSlot } from '../types/travel';

interface ProfileServiceModalProps {
  open: boolean;
  profile: TravelerProfile;
  workspaceSlot: WorkspaceSlot;
  onClose: () => void;
  onSaveProfile: (next: TravelerProfile) => void;
  onSwitchWorkspaceSlot: (slot: WorkspaceSlot) => void;
}

const AVATAR_EMOJIS = ['🌍', '✈️', '🤿', '🧗', '🧳', '🧭', '🏝️', '🗺️'];

export function ProfileServiceModal({
  open,
  profile,
  workspaceSlot,
  onClose,
  onSaveProfile,
  onSwitchWorkspaceSlot,
}: ProfileServiceModalProps) {
  const [draft, setDraft] = useState<TravelerProfile>(profile);

  useEffect(() => {
    if (open) setDraft(profile);
  }, [open, profile]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-[#E8E5DE] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between bg-[#FAF9F6]">
          <div>
            <h3 className="text-base font-extrabold text-[#141C21]">여권 프로필 &amp; 서비스 체험 모드</h3>
            <p className="text-[11px] text-[#606F78] mt-0.5">
              내 개인 여권을 관리하거나 신규 서비스 가입자 관점으로 바로 테스트해 볼 수 있습니다.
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

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Mode Switcher: Personal vs Service Sandbox */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-[#7D8C95] uppercase tracking-wider">
              워크스페이스 전환 (데이터 완전 분리)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSwitchWorkspaceSlot('personal')}
                className={`p-3.5 rounded-2xl border text-left transition space-y-1 ${
                  workspaceSlot === 'personal'
                    ? 'bg-[#E6F4F6] border-[#0D6E7A] ring-2 ring-[#0D6E7A]/20'
                    : 'bg-[#FAF9F6] border-[#E8E5DE] hover:border-[#0D6E7A]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#141C21] inline-flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#0D6E7A]" />내 여권 (@liah)
                  </span>
                  {workspaceSlot === 'personal' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#0D6E7A] text-white text-[10px] font-bold">
                      사용 중
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#606F78]">
                  최초 59개 여정(41개국·186도시) 기반 내 실제 기록장
                </p>
              </button>

              <button
                type="button"
                onClick={() => onSwitchWorkspaceSlot('sandbox')}
                className={`p-3.5 rounded-2xl border text-left transition space-y-1 ${
                  workspaceSlot === 'sandbox'
                    ? 'bg-[#EEF2FF] border-[#4361EE] ring-2 ring-[#4361EE]/20'
                    : 'bg-[#FAF9F6] border-[#E8E5DE] hover:border-[#4361EE]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#141C21] inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#4361EE]" />
                    신규 유저 체험
                  </span>
                  {workspaceSlot === 'sandbox' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#4361EE] text-white text-[10px] font-bold">
                      사용 중
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#606F78]">
                  빈 여권(0개 여정)에서 WorldPrint 서비스 온보딩 시뮬레이션
                </p>
              </button>
            </div>
          </div>

          {/* Profile Editor */}
          <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
            <p className="text-[11px] font-extrabold text-[#7D8C95] uppercase tracking-wider">
              현재 여권 프로필 편집
            </p>

            <div>
              <label className="block text-[11px] font-bold text-[#43525B] mb-1.5">여권 아이콘</label>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, avatarEmoji: em }))}
                    className={`w-9 h-9 rounded-xl border text-base flex items-center justify-center transition ${
                      draft.avatarEmoji === em
                        ? 'bg-[#E6F4F6] border-[#0D6E7A] shadow-xs'
                        : 'bg-[#FAF9F6] border-[#E8E5DE]'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#43525B] mb-1">표시 이름</label>
                <input
                  type="text"
                  value={draft.displayName}
                  onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#43525B] mb-1">핸들 (@ID)</label>
                <input
                  type="text"
                  value={draft.handle}
                  onChange={(e) => setDraft((p) => ({ ...p, handle: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#43525B] mb-1">여권 메인 타이틀</label>
              <input
                type="text"
                value={draft.passportTitle}
                onChange={(e) => setDraft((p) => ({ ...p, passportTitle: e.target.value }))}
                className="w-full px-3 py-2 font-semibold border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#43525B] mb-1">한 줄 소개</label>
              <textarea
                rows={2}
                value={draft.bio}
                onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                className="w-full px-3 py-2 border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none resize-none"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-[#E8E5DE] cursor-pointer">
              <div>
                <p className="font-bold text-[#141C21]">공개 여권 허용 (클라우드 서비스 확장용)</p>
                <p className="text-[11px] text-[#606F78]">
                  Firebase 연결 시 다른 사람에게 내 세계지도 발자국 요약을 공유할 수 있게 허용합니다.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.isPublicPassport}
                onChange={(e) => setDraft((p) => ({ ...p, isPublicPassport: e.target.checked }))}
                className="w-4 h-4 accent-[#0D6E7A]"
              />
            </label>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#EFECE6] bg-[#FAF9F6] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#606F78] bg-[#EAE6DD]"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveProfile(draft);
              onClose();
            }}
            className="px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-[#141C21] hover:bg-[#0D6E7A] transition"
          >
            프로필 저장
          </button>
        </div>
      </div>
    </div>
  );
}
