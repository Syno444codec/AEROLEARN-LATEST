import React, { useMemo, useState } from 'react';
import { Award, Medal, Shield, Trophy, UserCheck, UserPlus } from 'lucide-react';
import { FriendConnection, LeaderboardEntry } from '../types/aerolearn';
import { CareerRankEvaluation } from '../types/careerRank';
import { evaluateLeaderboardPeerRank } from '../lib/careerRank';
import { CareerRankBadge } from './career/CareerRankBadge';
import { deriveAeroLearnId, maskStudentId } from '../lib/privacy';
import { useFeedback } from '../lib/feedbackSystem';

interface LeaderboardViewProps {
  rankedEntries: LeaderboardEntry[];
  currentUserId: string;
  currentUniversity: string;
  currentCourse: string;
  connections: FriendConnection[];
  timeframe: 'global' | 'weekly' | 'monthly';
  onChangeTimeframe: (tf: 'global' | 'weekly' | 'monthly') => void;
  onQuickConnect: (peer: LeaderboardEntry) => void;
  isDemoMode: boolean;
  currentUserCareerRank?: CareerRankEvaluation | null;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  rankedEntries,
  currentUserId,
  currentUniversity,
  currentCourse,
  connections,
  timeframe,
  onChangeTimeframe,
  onQuickConnect,
  isDemoMode,
  currentUserCareerRank,
}) => {
  const { playSound } = useFeedback();
  const [scope, setScope] = useState<'all' | 'ipta' | 'class'>('ipta');

  const connectionStatusByUid = useMemo(() => {
    const map = new Map<string, FriendConnection['status']>();
    for (const c of connections) {
      const other = c.users.find((u) => u !== currentUserId);
      if (other) map.set(other, c.status);
    }
    return map;
  }, [connections, currentUserId]);

  const filteredList = useMemo(() => {
    if (scope === 'ipta') {
      const myCode = currentUniversity.split('—')[0].trim().toLowerCase();
      return rankedEntries.filter(
        (e) =>
          e.uid === currentUserId ||
          (e.university || '').split('—')[0].trim().toLowerCase() === myCode ||
          e.university === currentUniversity
      );
    }
    if (scope === 'class') {
      return rankedEntries.filter(
        (e) =>
          e.course.toLowerCase().includes(currentCourse.toLowerCase().split(' ')[0]) ||
          e.uid === currentUserId
      );
    }
    return rankedEntries;
  }, [rankedEntries, scope, currentUniversity, currentCourse, currentUserId]);

  const topThree = filteredList.slice(0, 3);
  const myIndex = filteredList.findIndex((e) => e.uid === currentUserId);
  const myEntry = myIndex >= 0 ? filteredList[myIndex] : null;

  const getScoreValue = (entry: LeaderboardEntry) => {
    if (timeframe === 'weekly') return entry.weeklyXp;
    if (timeframe === 'monthly') return entry.monthlyXp;
    return entry.xp;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#091529] tracking-tight">
            Academy Leaderboard &amp; Cohort Standings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Rankings computed from verified quiz scores, diagnostic problem-solving, chapter completions, and engine inspections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-blue-100/70 border border-blue-200/70 rounded-xl">
            {(['global', 'weekly', 'monthly'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => {
                  playSound('click');
                  onChangeTimeframe(tf);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer transition-colors ${
                  timeframe === tf
                    ? 'bg-[#0B192C] text-cyan-300 shadow-sm'
                    : 'text-slate-700 hover:text-[#091529]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-blue-100/70 border border-blue-200/70 rounded-xl">
            <button
              onClick={() => {
                playSound('click');
                setScope('all');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                scope === 'all' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
              }`}
            >
              Global Opt-In
            </button>
            <button
              onClick={() => {
                playSound('click');
                setScope('ipta');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                scope === 'ipta' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
              }`}
            >
              My Campus
            </button>
            <button
              onClick={() => {
                playSound('click');
                setScope('class');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                scope === 'class' ? 'bg-white text-[#091529] shadow-sm' : 'text-slate-600'
              }`}
            >
              My Class
            </button>
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#F0F7FF] border border-blue-200 text-xs text-[#0B192C] flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <span>
          {isDemoMode
            ? 'Sample Demo Mode: Classmate entries are local sandbox examples. Full matriculation numbers are masked with internal AeroLearn IDs (AL-XXXXXX).'
            : 'Privacy Guarantee: Complete matric numbers are never publicly exposed (masked + internal AeroLearn ID shown). Cross-campus Global standings display peers who explicitly opted in via Settings.'}
        </span>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((entry, idx) => {
          const isMe = entry.uid === currentUserId;
          const placeLabel = idx === 0 ? '1st Place' : idx === 1 ? '2nd Place' : '3rd Place';
          const peerEvaluation = !isMe || !currentUserCareerRank ? evaluateLeaderboardPeerRank(entry) : null;
          const cardRank = isMe && currentUserCareerRank ? currentUserCareerRank.currentRank : peerEvaluation!.rank;
          const cardIsProvisional =
            isMe && currentUserCareerRank ? currentUserCareerRank.status !== 'verified' : true;
          const cardStatusLabel =
            isMe && currentUserCareerRank ? currentUserCareerRank.statusLabel : 'Provisional';
          const internalId = deriveAeroLearnId(entry.uid);
          const maskedMatric = maskStudentId(entry.studentId);

          return (
            <div
              key={entry.uid}
              className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                idx === 0
                  ? 'aero-hero-panel text-white border-cyan-500/30 shadow-lg'
                  : isMe
                    ? 'bg-sky-50 border-blue-400 text-slate-900 shadow-sm'
                    : 'aero-surface-card text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      idx === 0 ? 'text-cyan-300' : 'text-blue-700'
                    }`}
                  >
                    {placeLabel} {isMe ? '· You' : ''}
                  </div>
                  <div className="text-lg font-display font-bold mt-1">{entry.fullName}</div>
                  <div className={`text-[11px] font-mono-num ${idx === 0 ? 'text-slate-300' : 'text-slate-500'}`}>
                    {internalId} · {maskedMatric} · {entry.university?.split('—')[0].trim() || 'Campus'}
                  </div>
                  <div className={`text-[11px] truncate ${idx === 0 ? 'text-slate-400' : 'text-slate-500'}`}>
                    {entry.course}
                  </div>
                </div>
                {idx === 0 ? (
                  <Trophy className="w-7 h-7 text-cyan-300 shrink-0" />
                ) : (
                  <Medal
                    className={`w-6 h-6 shrink-0 ${
                      idx === 1 ? 'text-blue-500' : 'text-amber-600'
                    }`}
                  />
                )}
              </div>

              <div
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                  idx === 0
                    ? 'bg-white/5 border-white/10'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="p-1 rounded-lg bg-[#0B192C] shrink-0">
                  <CareerRankBadge rank={cardRank} size="xs" provisional={cardIsProvisional} />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-semibold truncate ${
                      idx === 0 ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {cardRank.shortTitle}
                  </div>
                  <div
                    className={`text-[10px] ${
                      idx === 0
                        ? cardIsProvisional
                          ? 'text-cyan-300'
                          : 'text-emerald-300'
                        : cardIsProvisional
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {cardRank.code} · {cardStatusLabel}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-current/10 text-xs">
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>XP</div>
                  <div className="font-mono-num font-semibold text-sm">
                    {getScoreValue(entry).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>Marks</div>
                  <div className="font-mono-num font-semibold text-sm">{entry.totalMarks}</div>
                </div>
                <div>
                  <div className={idx === 0 ? 'text-slate-400' : 'text-slate-500'}>Avg Quiz</div>
                  <div className="font-mono-num font-semibold text-sm">{entry.avgQuizScore}%</div>
                </div>
              </div>

              <div className={`text-[11px] ${idx === 0 ? 'text-cyan-300' : 'text-slate-600'}`}>
                {entry.badges.length > 0 ? entry.badges.join(' · ') : 'Rising Trainee'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Personal Rank Summary */}
      {myEntry && (
        <div className="aero-surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs border-blue-300">
          <div className="flex items-center gap-3 font-medium text-[#091529]">
            {currentUserCareerRank ? (
              <div className="p-1 rounded-lg bg-[#0B192C] shrink-0">
                <CareerRankBadge
                  rank={currentUserCareerRank.currentRank}
                  size="sm"
                  provisional={currentUserCareerRank.status !== 'verified'}
                />
              </div>
            ) : (
              <Award className="w-5 h-5 text-blue-600" />
            )}
            <div>
              <div>
                Your Current Position: <strong className="font-mono-num text-blue-700">#{myIndex + 1}</strong> of{' '}
                {filteredList.length} peers · ID <span className="font-mono-num text-blue-800">{deriveAeroLearnId(currentUserId)}</span>
              </div>
              {currentUserCareerRank && (
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {currentUserCareerRank.currentRank.title} ·{' '}
                  <span
                    className={
                      currentUserCareerRank.status === 'verified'
                        ? 'text-emerald-700 font-medium'
                        : 'text-amber-700 font-medium'
                    }
                  >
                    {currentUserCareerRank.statusLabel}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="text-slate-700 font-mono-num">
            {getScoreValue(myEntry).toLocaleString()} XP · {myEntry.totalMarks} Total Marks ·{' '}
            {myEntry.quizzesCompleted} Quizzes · {myEntry.avgQuizScore}% Avg
          </div>
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="aero-surface-card rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">Rank</th>
              <th className="py-2.5 px-3 font-semibold">Student (Masked ID)</th>
              <th className="py-2.5 px-3 font-semibold">Campus &amp; Programme</th>
              <th className="py-2.5 px-3 font-semibold">Career Rank</th>
              <th className="py-2.5 px-3 font-semibold text-right">Quizzes</th>
              <th className="py-2.5 px-3 font-semibold text-right">Avg Score</th>
              <th className="py-2.5 px-3 font-semibold text-right">Marks</th>
              <th className="py-2.5 px-3 font-semibold text-right">XP</th>
              <th className="py-2.5 px-3 font-semibold">Achievement Badges</th>
              <th className="py-2.5 pl-3 font-semibold text-right">Connect</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.map((entry, idx) => {
              const isMe = entry.uid === currentUserId;
              const connStatus = connectionStatusByUid.get(entry.uid);
              const peerEval = !isMe || !currentUserCareerRank ? evaluateLeaderboardPeerRank(entry) : null;
              const rowRank = isMe && currentUserCareerRank ? currentUserCareerRank.currentRank : peerEval!.rank;
              const rowProvisional =
                isMe && currentUserCareerRank ? currentUserCareerRank.status !== 'verified' : true;
              const rowStatusText =
                isMe && currentUserCareerRank ? currentUserCareerRank.statusLabel : 'Provisional';
              return (
                <tr
                  key={entry.uid}
                  className={`border-b border-slate-100 ${
                    isMe ? 'bg-sky-50/80 font-medium' : 'hover:bg-blue-50/40'
                  }`}
                >
                  <td className="py-3 pr-3 font-mono-num font-semibold text-[#091529]">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-3 text-[#091529]">
                    {entry.fullName} {isMe ? '(You)' : ''}
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {deriveAeroLearnId(entry.uid)} · {maskStudentId(entry.studentId)}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    <div className="font-medium text-slate-800">
                      {entry.university?.split('—')[0].trim() || 'Malaysian IPTA'}
                    </div>
                    <div className="text-[11px] text-slate-500">{entry.course}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2 min-w-[165px]">
                      <div className="p-0.5 rounded-md bg-[#0B192C] shrink-0">
                        <CareerRankBadge rank={rowRank} size="xs" provisional={rowProvisional} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">{rowRank.shortTitle}</div>
                        <div
                          className={`text-[10px] ${
                            rowProvisional ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {rowRank.code} · {rowStatusText}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.quizzesCompleted}</td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.avgQuizScore}%</td>
                  <td className="py-3 px-3 text-right font-mono-num">{entry.totalMarks}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-blue-700">
                    {getScoreValue(entry).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                    {entry.badges.join(' · ') || '—'}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {isMe ? (
                      <span className="text-[11px] text-slate-400">—</span>
                    ) : connStatus === 'accepted' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <UserCheck className="w-3.5 h-3.5" /> Connected
                      </span>
                    ) : connStatus === 'pending' ? (
                      <span className="text-[11px] text-amber-700 font-medium">Pending</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('notification');
                          onQuickConnect(entry);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0B192C] text-cyan-200 text-[11px] font-medium hover:bg-[#112542] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" /> Connect
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
